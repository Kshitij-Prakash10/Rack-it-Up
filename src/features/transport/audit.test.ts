import { describe, expect, it } from "vitest";
import { City, Mode, TransportRequest, type TransportOption } from "@/lib/schemas";
import { haversineKm } from "@/lib/geo/haversine";
import { getLandmarks, getTariffs, type Landmark } from "@/lib/seed/load";
import { autoAvailable, metroAvailable } from "./availability";
import { airportBusFare, autoFare, busFare, fareFor, metroFare } from "./fares";
import { compareLeg } from "./index";
import { buildOptions, WALK_ONLY_MAX_KM } from "./scorer";

/**
 * SF12 audit: every city × mode the engine can produce. Offline only
 * (committed route cache or haversine; no OSRM, no LLM).
 */

const CITIES = City.options;
const KM_GRID = [0, 0.5, 1, 1.5, 2, 3, 5, 8, 12, 18, 25, 40, 60, 80];
const TIMES = ["03:00", "09:30", "13:00", "22:30"];

const isInt = (n: number) => Number.isFinite(n) && Number.isInteger(n);

/** Closest pair to `targetKm` among non-airport landmarks (airport legs are tested separately). */
function pairNear(city: City, targetKm: number): [Landmark, Landmark] {
  const ls = getLandmarks(city).filter((l) => l.kind !== "airport");
  let best: [Landmark, Landmark] = [ls[0], ls[1]];
  let bestGap = Infinity;
  for (let i = 0; i < ls.length; i++) {
    for (let j = i + 1; j < ls.length; j++) {
      const d = haversineKm(ls[i], ls[j]);
      if (d < 0.3 || d > 70) continue;
      const gap = Math.abs(d - targetKm);
      if (gap < bestGap) {
        bestGap = gap;
        best = [ls[i], ls[j]];
      }
    }
  }
  return best;
}

/** Cheapest fare a single segment of `mode` can ever cost one passenger in `city`. */
function minFare(city: City, mode: Mode): number {
  const t = getTariffs(city);
  switch (mode) {
    case "walk":
      return 0;
    case "auto":
      return t.auto.baseFareInr;
    case "bus":
      return Math.min(t.bus.baseFareInr, t.airportBus.minInr);
    case "metro":
      return Math.min(...t.metro.slabs.map((s) => s.fareInr));
    case "cab":
      return t.cab.baseInr[0];
  }
}

function assertOptionSane(city: City, o: TransportOption, legs: { from: Landmark; to: Landmark }) {
  const t = getTariffs(city);
  const where = `${city} ${legs.from.id}→${legs.to.id} ${o.id}`;
  for (const v of [o.costMinInr, o.costMaxInr, o.minutes, o.co2g, o.walkMeters]) expect(isInt(v), where).toBe(true);
  expect(o.costMinInr, where).toBeLessThanOrEqual(o.costMaxInr);
  // the cheapest paid segment sets a floor for the whole option
  const paid = o.segments.filter((s) => s.mode !== "walk");
  if (paid.length) expect(o.costMinInr, where).toBeGreaterThanOrEqual(Math.min(...paid.map((s) => minFare(city, s.mode))));
  // availability
  if (o.modes.includes("metro")) {
    expect(metroAvailable(t), where).toBe(true);
    expect(legs.from.metroStation && legs.to.metroStation, where).toBeTruthy();
  }
  if (!autoAvailable(city)) expect(o.modes, where).not.toContain("auto");
  if (o.id === "walk" && !o.excluded) expect(o.walkMeters, where).toBeLessThanOrEqual(WALK_ONLY_MAX_KM * 1000);
  // estimate labelling: every non-free option in a non-official tariff is flagged
  if (o.costMaxInr > 0 && o.modes.includes("cab")) expect(o.costEstimated, where).toBe(true);
}

describe.each(CITIES)("%s", (city) => {
  const t = getTariffs(city);

  it("tariff data is self-consistent", () => {
    // metro slabs ascending in distance and fare; the last slab is open-ended
    const slabs = t.metro.slabs;
    expect(slabs[slabs.length - 1].maxKm).toBeNull();
    for (let i = 1; i < slabs.length; i++) {
      expect(slabs[i].fareInr).toBeGreaterThanOrEqual(slabs[i - 1].fareInr);
      if (slabs[i].maxKm !== null) expect(slabs[i].maxKm!).toBeGreaterThan(slabs[i - 1].maxKm!);
    }
    expect(t.bus.capInr).toBeGreaterThanOrEqual(t.bus.baseFareInr);
    expect(t.airportBus.maxInr).toBeGreaterThanOrEqual(t.airportBus.minInr);
    expect(t.cab.baseInr[1]).toBeGreaterThanOrEqual(t.cab.baseInr[0]);
    expect(t.cab.surge.max).toBeLessThanOrEqual(2);
    expect(t.auto.night.multiplier).toBeGreaterThanOrEqual(1);
    expect(t.bikeTaxiAllowed).toBe(false);
  });

  it.each(TIMES)("fares at %s are finite integers, ≥ the minimum fare and monotonic in distance", (at) => {
    for (const mode of Mode.options) {
      let prev = -Infinity;
      let prevMax = -Infinity;
      for (const km of KM_GRID) {
        const f = fareFor(city, mode, km, at);
        const where = `${city} ${mode} ${km} km @${at}`;
        expect(isInt(f.minInr) && isInt(f.maxInr), where).toBe(true);
        expect(f.minInr, where).toBeLessThanOrEqual(f.maxInr);
        expect(f.minInr, where).toBeGreaterThanOrEqual(minFare(city, mode));
        expect(f.minInr, where).toBeGreaterThanOrEqual(prev);
        expect(f.maxInr, where).toBeGreaterThanOrEqual(prevMax);
        prev = f.minInr;
        prevMax = f.maxInr;
      }
    }
  });

  it("component fare functions respect their own bounds", () => {
    let prevAir = -Infinity;
    for (const km of KM_GRID) {
      const a = airportBusFare(t, km);
      expect(isInt(a), `${city} airport bus ${km} km`).toBe(true);
      expect(a, `${city} airport bus ${km} km ≥ min`).toBeGreaterThanOrEqual(t.airportBus.minInr);
      expect(a, `${city} airport bus ${km} km ≤ max`).toBeLessThanOrEqual(t.airportBus.maxInr);
      expect(a).toBeGreaterThanOrEqual(prevAir);
      prevAir = a;
      expect(busFare(t, km)).toBeLessThanOrEqual(t.bus.capInr);
      expect(metroFare(t, km).fareInr).toBeLessThanOrEqual(Math.max(...t.metro.slabs.map((s) => s.fareInr)));
      // night surcharge only ever raises the auto meter
      expect(autoFare(t, km, "23:30")).toBeGreaterThanOrEqual(autoFare(t, km, "13:00"));
    }
  });

  it.each([
    ["short", 1.5],
    ["medium", 6],
    ["long", 18],
  ] as const)("%s leg (~%s km): only available modes, sane fares", async (_label, km) => {
    const [from, to] = pairNear(city, km);
    for (const departAt of TIMES) {
      for (const safety of ["standard", "high"] as const) {
        for (const partySize of [1, 4]) {
          const req = TransportRequest.parse({ city, fromLandmarkId: from.id, toLandmarkId: to.id, departAt, safety, partySize });
          const r = await compareLeg(req);
          expect(r.options.length, `${city} ${from.id}→${to.id}`).toBeGreaterThan(0);
          expect(r.options.some((o) => !o.excluded), `${city} ${from.id}→${to.id} has a usable option`).toBe(true);
          for (const o of r.options) assertOptionSane(city, o, { from, to });
        }
      }
    }
  });

  it("airport legs offer only available modes with sane fares", async () => {
    const airport = getLandmarks(city).find((l) => l.kind === "airport");
    if (!airport) return;
    const others = getLandmarks(city).filter((l) => l.kind !== "airport" && haversineKm(l, airport) <= 79);
    const to = others.sort((a, b) => haversineKm(a, airport) - haversineKm(b, airport))[Math.floor(others.length / 2)];
    if (!to) return;
    for (const departAt of TIMES) {
      const r = await compareLeg(TransportRequest.parse({ city, fromLandmarkId: airport.id, toLandmarkId: to.id, departAt, partySize: 2 }));
      for (const o of r.options) assertOptionSane(city, o, { from: airport, to });
      const bus = r.options.find((o) => o.id === "airport_bus");
      if (bus) {
        const busSeg = bus.segments.find((s) => s.mode === "bus")!;
        expect(busSeg).toBeTruthy();
        // two riders, each at least the airport-bus minimum
        expect(bus.costMinInr).toBeGreaterThanOrEqual(2 * t.airportBus.minInr);
      }
    }
  });
});

describe("availability rules", () => {
  it("metro is only available where a fare table is active and stations are seeded", () => {
    for (const city of CITIES) {
      const t = getTariffs(city);
      const stations = getLandmarks(city).filter((l) => l.metroStation).length;
      if (t.metro.activeTable === "none") expect(metroAvailable(t), city).toBe(false);
      if (stations === 0) expect(getTariffs(city).metro.activeTable, `${city} has no stations`).toBe("none");
    }
  });

  it("no auto where the tariff notes say there are no autos (Darjeeling, Shimla, Leh)", () => {
    expect(autoAvailable("darjeeling")).toBe(false);
    expect(autoAvailable("shimla")).toBe(false);
    expect(autoAvailable("leh")).toBe(false);
    expect(autoAvailable("srinagar")).toBe(true);
    expect(autoAvailable("bengaluru")).toBe(true);
  });
});

describe("SF12 regressions", () => {
  it("airport bus rounding never leaves the tariff band (Mumbai ₹151–₹276)", () => {
    const t = getTariffs("mumbai");
    expect(airportBusFare(t, 0)).toBe(151);
    expect(airportBusFare(t, 5)).toBe(151);
    expect(airportBusFare(t, 25)).toBe(200);
    expect(airportBusFare(t, 34.5)).toBe(276);
    expect(airportBusFare(t, 80)).toBe(276);
    // Bengaluru unchanged: ₹8/km rounded to ₹10 inside ₹150–₹350
    const b = getTariffs("bengaluru");
    expect(airportBusFare(b, 41)).toBe(330);
    expect(airportBusFare(b, 10)).toBe(150);
  });

  it("no-auto hill cities still offer walk, bus and cab, and use a cab for the airport last mile", async () => {
    const r = await compareLeg(TransportRequest.parse({ city: "shimla", fromLandmarkId: "shm_jakhoo", toLandmarkId: "shm_summer_hill", departAt: "13:00" }));
    expect(r.options.map((o) => o.id).sort()).toEqual(expect.arrayContaining(["bus", "cab"]));
    expect(r.options.some((o) => o.modes.includes("auto"))).toBe(false);
    const air = await compareLeg(TransportRequest.parse({ city: "darjeeling", fromLandmarkId: "djl_airport", toLandmarkId: "djl_kunga", departAt: "13:00" }));
    const bus = air.options.find((o) => o.id === "airport_bus")!;
    expect(bus.modes).toEqual(["bus", "cab"]);
    expect(bus.label).toBe("Airport bus + cab");
    expect(bus.costEstimated).toBe(true);
    expect(bus.sources).toEqual(expect.arrayContaining(getTariffs("darjeeling").cab.sourceIds));
  });

  it("metro is never offered in a city without an active fare table, even with stations on both ends", () => {
    const [a, b] = getLandmarks("bengaluru").filter((l) => l.metroStation && l.kind !== "airport");
    const base = {
      city: "bengaluru" as const, departAt: "13:00", preference: "balanced" as const, safety: "standard" as const, partySize: 1,
      from: { lat: a.lat, lon: a.lon, landmark: a }, to: { lat: b.lat, lon: b.lon, landmark: b },
      road: { km: 8, minutesFreeFlow: 20 }, walkKm: 7, precipProbability: null,
    };
    expect(metroAvailable({ metro: { ...getTariffs("bengaluru").metro, activeTable: "none" } })).toBe(false);
    // Mumbai's metro table is "none": the same station-tagged endpoints yield no metro option there
    expect(buildOptions({ ...base, city: "mumbai" }).some((o) => o.modes.includes("metro"))).toBe(false);
    expect(buildOptions(base).some((o) => o.modes.includes("metro"))).toBe(true);
  });
});
