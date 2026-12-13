import { mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { getLandmark } from "@/lib/seed/load";
import { RouteCache } from "@/lib/seed/schemas";
import { osrmRoute } from "./osrm";

const CITY = "bengaluru";
const CACHE_PATH = fileURLToPath(new URL("../../../data/cache/osrm/bengaluru.json", import.meta.url));

// The fallback itinerary for the two-day, ₹3,000 airport demo.
const HERO_PAIRS = [
  "blr_airport:indiranagar",
  "indiranagar:ulsoor_lake",
  "ulsoor_lake:shivajinagar",
  "shivajinagar:vv_puram",
  "vv_puram:indiranagar",
  "indiranagar:shivajinagar",
  "shivajinagar:bull_temple",
  "bull_temple:brigade_road",
  "brigade_road:indiranagar",
];

/** From the repo root: pnpm dlx tsx src/lib/geo/warmCache.ts [fromId:toId ...] */
export async function warmCache(pairs: readonly string[], cachePath = CACHE_PATH) {
  const routes = [...new Set(pairs)].map((pair) => {
    const [fromId, toId, extra] = pair.split(":");
    const from = getLandmark(CITY, fromId);
    const to = getLandmark(CITY, toId);
    if (!from || !to || from.id === to.id || extra !== undefined) {
      throw new Error(`Expected a pair of distinct Bengaluru landmark IDs (fromId:toId): ${pair}`);
    }
    return { pair, key: `${from.id}__${to.id}__driving`, from, to };
  });
  const cache = RouteCache.parse(JSON.parse(await readFile(cachePath, "utf8")));
  const failed: string[] = [];
  let added = 0;

  for (const { pair, key, from, to } of routes) {
    if (cache.routes[key]) continue;
    const route = await osrmRoute(from, to);
    if (route) {
      cache.routes[key] = route;
      added++;
    } else {
      failed.push(pair);
    }
  }

  if (added > 0) {
    const tempDir = await mkdtemp(join(dirname(cachePath), ".warm-cache-"));
    try {
      const tempPath = join(tempDir, "bengaluru.json");
      await writeFile(tempPath, `${JSON.stringify(cache, null, 2)}\n`);
      await rename(tempPath, cachePath);
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  }
  return { added, failed };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const pairs = process.argv.slice(2);
  warmCache(pairs.length ? pairs : HERO_PAIRS).then(({ added, failed }) => {
    console.log(`Added ${added} routes to ${CACHE_PATH}.`);
    if (failed.length) {
      console.error(`OSRM did not return routes for ${failed.join(", ")}.`);
      process.exitCode = 1;
    }
  }).catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  });
}
