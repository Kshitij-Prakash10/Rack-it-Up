import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { RouteCache } from "@/lib/seed/schemas";
import { resetOsrmState } from "./osrm";
import { warmCache } from "./warmCache";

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
