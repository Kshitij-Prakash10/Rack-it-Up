import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { RouteCache } from "@/lib/seed/schemas";
import { resetOsrmState } from "./osrm";
import { warmAllPairs, warmCache } from "./warmCache";
import { getLandmarks } from "@/lib/seed/load";

afterEach(() => {
  vi.unstubAllGlobals();
  resetOsrmState();
});

it("writes valid new driving routes and preserves previously cached routes", async () => {
  const dir = await mkdtemp(join(tmpdir(), "smartjourney-cache-"));
  const path = join(dir, "bengaluru.json");
  const previous = { note: "test", routes: { indiranagar__ulsoor_lake__driving: { km: 2, minutes: 6 } } };
  const fetch = vi.fn().mockResolvedValue(Response.json({ code: "Ok", routes: [{ distance: 38000, duration: 3000 }] }));
  vi.stubGlobal("fetch", fetch);
  try {
    await writeFile(path, JSON.stringify(previous));
    expect(await warmCache(["indiranagar:ulsoor_lake", "blr_airport:indiranagar", "blr_airport:indiranagar"], path))
      .toEqual({ added: 1, failed: [] });
    const cache = RouteCache.parse(JSON.parse(await readFile(path, "utf8")));
    expect(cache).toEqual({ ...previous, routes: { ...previous.routes, blr_airport__indiranagar__driving: { km: 38, minutes: 50 } } });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][0]).toContain("/route/v1/driving/77.706300,13.198900;77.640800,12.978400");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it("warms every ordered landmark pair from one OSRM table request and skips unroutable pairs", async () => {
  const dir = await mkdtemp(join(tmpdir(), "smartjourney-cache-"));
  const path = join(dir, "bengaluru.json");
  const n = getLandmarks("bengaluru").length;
  const distances = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : 1000 * (i + j + 1))));
  const durations = distances.map((row) => row.map((d) => d / 10));
  distances[0][1] = null as unknown as number;
  const fetch = vi.fn().mockResolvedValue(Response.json({ code: "Ok", distances, durations }));
  vi.stubGlobal("fetch", fetch);
  try {
    await writeFile(path, JSON.stringify({ note: "test", routes: {} }));
    const { added, failed } = await warmAllPairs(path);
    expect(added).toBe(n * (n - 1) - 1);
    expect(failed).toHaveLength(1);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][0]).toContain("/table/v1/driving/");
    const cache = RouteCache.parse(JSON.parse(await readFile(path, "utf8")));
    const [a, b] = getLandmarks("bengaluru");
    expect(cache.routes[`${b.id}__${a.id}__driving`]).toEqual({ km: 2, minutes: 3.3 });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it("leaves the cache untouched when the table request fails", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("down", { status: 503 })));
  await expect(warmAllPairs("/nonexistent/never-written.json")).rejects.toThrow(/cache was not changed/);
});
