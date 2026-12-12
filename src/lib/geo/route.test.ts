import { afterEach, describe, expect, it, vi } from "vitest";
import { getRoute, haversineRoute } from "./route";
import { resetOsrmState } from "./osrm";

const AIRPORT = { lat: 13.1989, lon: 77.7063 };
const INDIRANAGAR = { lat: 12.9784, lon: 77.6408 };

afterEach(() => {
  vi.unstubAllGlobals();
  resetOsrmState();
});

describe("getRoute", () => {
  it("network=false never calls fetch and uses haversine × detour", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    const r = await getRoute({ city: "bengaluru", from: AIRPORT, to: INDIRANAGAR, network: false });
    expect(f).not.toHaveBeenCalled();
    expect(r.source).toBe("haversine");
    expect(r.km).toBeCloseTo(haversineRoute("bengaluru", AIRPORT, INDIRANAGAR).km, 5);
    expect(r.minutesFreeFlow).toBeGreaterThan(30);
  });

  it("dead OSRM falls back to haversine quickly, then skips OSRM during cool-down", async () => {
    const f = vi.fn().mockRejectedValue(new Error("connect ECONNREFUSED"));
    vi.stubGlobal("fetch", f);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const t0 = Date.now();
    const r = await getRoute({ city: "bengaluru", from: AIRPORT, to: INDIRANAGAR, network: true });
    expect(r.source).toBe("haversine");
    const r2 = await getRoute({ city: "bengaluru", from: INDIRANAGAR, to: AIRPORT, network: true });
    expect(r2.source).toBe("haversine");
    expect(f).toHaveBeenCalledTimes(1);
    expect(Date.now() - t0).toBeLessThan(1500);
  });

  it("uses OSRM (lon,lat order) and caches the result in memory", async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: "Ok", routes: [{ distance: 38000, duration: 3000 }] })));
    vi.stubGlobal("fetch", f);
    const q = { city: "bengaluru" as const, from: { lat: 13.0, lon: 77.5 }, to: { lat: 12.9, lon: 77.6 }, network: true };
    const r = await getRoute(q);
    expect(r).toEqual({ km: 38, minutesFreeFlow: 50, source: "osrm" });
    expect(String(f.mock.calls[0][0])).toContain("/route/v1/driving/77.500000,13.000000;77.600000,12.900000");
    const again = await getRoute(q);
    expect(again.source).toBe("cache");
    expect(f).toHaveBeenCalledTimes(1);
  });
});
