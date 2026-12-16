import { describe, expect, it } from "vitest";
import { TransportRequest, type TransportOption } from "@/lib/schemas";
import { getLandmark } from "@/lib/seed/load";
import { compareLeg, TransportInputError } from "./index";
import { buildOptions, effectiveWeights, normalizer, rankOptions, scoreLeg, type LegContext } from "./scorer";

const leg = (over: Partial<TransportRequest> = {}) =>
  TransportRequest.parse({ city: "bengaluru", fromLandmarkId: "blr_airport", toLandmarkId: "indiranagar", departAt: "22:00", ...over });

/** Short synthetic leg with no landmarks (no metro/airport bus). */
const shortCtx = (over: Partial<LegContext> = {}): LegContext => ({
  city: "bengaluru",
  departAt: "14:00",
  preference: "balanced",
  safety: "standard",
  partySize: 1,
  from: { lat: 12.97, lon: 77.6, landmark: null },
  to: { lat: 12.977, lon: 77.6, landmark: null },
  road: { km: 0.9, minutesFreeFlow: 2.5 },
  walkKm: 0.9,
  precipProbability: null,
  ...over,
});

const byId = (opts: TransportOption[], id: string) => opts.find((o) => o.id === id)!;

describe("ranking on the hero leg Airport → Indiranagar", () => {
  it("#5 cheapest ranks bus/metro above cab (22:00 and midday)", async () => {
    for (const departAt of ["22:00", "13:00"]) {
      const r = await compareLeg(leg({ preference: "cheapest", departAt }));
      const transit = r.options.filter((o) => !o.excluded && (o.modes.includes("bus") || o.modes.includes("metro")));
      expect(transit.length).toBeGreaterThan(0);
      const cab = byId(r.options, "cab");
      expect(Math.min(...transit.map((o) => o.rank))).toBeLessThan(cab.rank);
      expect(r.options[0].modes).toContain("bus");
    }
  });

  it("#6 fastest at 03:00 (multiplier 1.0) ranks cab first", async () => {
    const r = await compareLeg(leg({ preference: "fastest", departAt: "03:00" }));
    expect(r.options[0].id).toBe("cab");
    expect(r.recommendedId).toBe("cab");
    expect(byId(r.options, "cab").trafficMultiplier).toBe(1);
  });

  it("offers only the airport bus and cab on the hero leg, with the airport pickup surcharge", async () => {
    const r = await compareLeg(leg({ safety: "high" }));
    expect(r.options.map((o) => o.id)).toEqual(["airport_bus", "cab"]);
    expect(byId(r.options, "airport_bus").penalties.nightBus).toBe(0.2);
    for (const o of r.options) {
      for (const v of [o.score, o.costMinInr, o.costMaxInr, o.minutes, o.co2g, o.walkMeters]) expect(Number.isFinite(v)).toBe(true);
      expect(Number.isInteger(o.costMinInr) && Number.isInteger(o.costMaxInr) && Number.isInteger(o.co2g)).toBe(true);
      expect(o.costMinInr).toBeLessThanOrEqual(o.costMaxInr);
    }
    expect(r.options.map((o) => o.rank)).toEqual(r.options.map((_, i) => i + 1));
    expect(r.estTrafficLabel).toBe("est. traffic");
  });

  it("night auto fare stays 1.5× the day fare for a short city leg", () => {
    const night = byId(buildOptions(shortCtx({ departAt: "23:00" })), "auto");
    const day = byId(buildOptions(shortCtx({ departAt: "13:00" })), "auto");
    expect(night.costMinInr).toBe(Math.round(day.costMinInr * 1.5));
  });

  it("adds the airport surcharge to both ends of the fare band per cab", () => {
    const cityLeg = shortCtx({ partySize: 6 });
    const airportLeg = { ...cityLeg, from: { ...cityLeg.from, landmark: getLandmark("bengaluru", "blr_airport")! } };
    const city = byId(buildOptions(cityLeg), "cab");
    const airport = byId(buildOptions(airportLeg), "cab");
    expect(airport.costMinInr - city.costMinInr).toBe(400);
    expect(airport.costMaxInr - city.costMaxInr).toBe(400);
    expect(airport.costEstimated).toBe(true);
  });

  it("does not offer a meter auto above 20 road km", () => {
    const options = (km: number) => buildOptions(shortCtx({ road: { km, minutesFreeFlow: 40 }, walkKm: 18 }));
    expect(options(20).some((o) => o.id === "auto")).toBe(true);
    expect(options(20.01).some((o) => o.id === "auto")).toBe(false);
  });
});

describe("penalties & exclusions", () => {
  it("#7 night penalty: a walk segment > 500 m after 21:00 lowers its rank", () => {
    const day = scoreLeg(shortCtx({ departAt: "14:00" }));
    const night = scoreLeg(shortCtx({ departAt: "22:30" }));
    const walkDay = byId(day, "walk");
    const walkNight = byId(night, "walk");
    expect(walkDay.rank).toBe(1);
    expect(walkNight.penalties.nightWalk).toBeGreaterThan(0);
    expect(walkNight.rank).toBeGreaterThan(walkDay.rank);
  });

  it("walk over 3 km is excluded and ranked last", () => {
    const opts = scoreLeg(shortCtx({ road: { km: 4.5, minutesFreeFlow: 11 }, walkKm: 4.2 }));
    const walk = byId(opts, "walk");
    expect(walk.excluded).toBe(true);
    expect(walk.excludedReason).toMatch(/3 km/);
    expect(walk.rank).toBe(opts.length);
  });

  it("metro is excluded outside service hours", () => {
    const ctx = async (departAt: string) => byId((await compareLeg(leg({ fromLandmarkId: "majestic", departAt }))).options, "metro");
    return Promise.all([ctx("09:00"), ctx("23:30")]).then(([day, late]) => {
      expect(day.excluded).toBe(false);
      expect(late.excluded).toBe(true);
    });
  });

  it("city bus is excluded overnight", () => {
    const ctx = async (departAt: string) => byId((await compareLeg(leg({ fromLandmarkId: "mg_road", toLandmarkId: "indiranagar", departAt }))).options, "bus");
    return Promise.all([ctx("18:00"), ctx("02:00")]).then(([day, night]) => {
      expect(day.excluded).toBe(false);
      expect(night.excluded).toBe(true);
    });
  });

  it("rain > 60% flips the ranking away from auto/walk", () => {
    const ctx = shortCtx({ road: { km: 2.5, minutesFreeFlow: 7 }, walkKm: 2.4 });
    const dry = scoreLeg(ctx);
    const wet = scoreLeg({ ...ctx, precipProbability: 85 });
    expect(["auto", "walk"]).toContain(dry[0].id);
    expect(["auto", "walk"]).not.toContain(wet[0].id);
    expect(byId(wet, "auto").penalties.rain).toBe(0.2);
    expect(byId(scoreLeg({ ...ctx, precipProbability: 40 }), "auto").penalties.rain).toBe(0);
  });

  it("night doubles the safety weight; weights sum to 1", () => {
    const day = effectiveWeights({ city: "bengaluru", departAt: "14:00", preference: "balanced", safety: "standard" });
    const high = effectiveWeights({ city: "bengaluru", departAt: "14:00", preference: "balanced", safety: "high" });
    const night = effectiveWeights({ city: "bengaluru", departAt: "22:00", preference: "balanced", safety: "standard" });
    for (const w of [day, high, night]) expect(Object.values(w).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
    expect(high).toEqual(day);
    expect(night.safety).toBeGreaterThan(day.safety);
  });

  it("night rules change the cheapest Bengaluru option at 22:30 and have no effect at noon", async () => {
    const route = { fromLandmarkId: "mg_road", toLandmarkId: "brigade_road", preference: "cheapest" } as const;
    const atNight = leg({ ...route, departAt: "22:30" });
    const standardNight = await compareLeg(atNight);
    const highNight = await compareLeg({ ...atNight, safety: "high" });
    expect(standardNight.recommendedId).toBe("walk");
    expect(highNight.recommendedId).toBe("auto");
    expect(byId(highNight.options, "walk").excludedReason).toMatch(/500 m/);
    const atNoon = leg({ ...route, departAt: "12:00" });
    expect((await compareLeg({ ...atNoon, safety: "high" })).options).toEqual((await compareLeg(atNoon)).options);
  });

  it("uses individual walk segments and doubles the city bus penalty on high at night", () => {
    const ctx = shortCtx({ departAt: "22:30", road: { km: 2, minutesFreeFlow: 7 }, walkKm: 2 });
    const standard = byId(buildOptions(ctx), "bus");
    const high = byId(buildOptions({ ...ctx, safety: "high" }), "bus");
    expect(high.walkMeters).toBe(800);
    expect(high.excluded).toBe(false);
    expect(high.penalties.nightBus).toBe(standard.penalties.nightBus * 2);
  });
});

describe("normalization", () => {
  it("#8 all-equal values do not produce NaN", () => {
    const n = normalizer([5, 5, 5]);
    expect(n(5)).toBe(0);
    expect(normalizer([])(3)).toBe(0);
    const base = buildOptions(shortCtx());
    const clones = base.map((o) => ({ ...o, costMinInr: 50, costMaxInr: 50, minutes: 10, co2g: 100, walkMeters: 0, trafficMultiplier: 1, penalties: { nightWalk: 0, nightBus: 0, rain: 0 } }));
    const ranked = rankOptions(clones, shortCtx());
    for (const o of ranked) expect(Number.isNaN(o.score)).toBe(false);
    expect(ranked.every((o) => o.score === 0)).toBe(true);
  });

  it("tie-break: lower cost midpoint, then fewer minutes", () => {
    const [a] = buildOptions(shortCtx());
    const mk = (id: string, cost: number, minutes: number) => ({ ...a, id, costMinInr: cost, costMaxInr: cost, minutes, co2g: 0, walkMeters: 0, excluded: false, penalties: { nightWalk: 0, nightBus: 0, rain: 0 } });
    // cost +₹30 (0.6 of the ₹50 floor × 0.35) exactly offsets −14 min (0.7 of the 20 min floor × 0.30) → equal scores
    const ranked = rankOptions([mk("slow_cheap", 10, 34), mk("fast_dear", 40, 20)], shortCtx());
    expect(ranked[0].score).toBe(ranked[1].score);
    expect(ranked[0].id).toBe("slow_cheap");
  });

  it("same origin and destination reports an empty comparison with an explanation", async () => {
    const r = await compareLeg(leg({ fromLandmarkId: "mg_road", toLandmarkId: "mg_road" }));
    expect(r.options).toEqual([]);
    expect(r.recommendedId).toBe("");
    expect(r.reason).toMatch(/same place/);
  });

  it("rejects distances over 80 km and a short leg outside the seeded city area", async () => {
    await expect(compareLeg(leg({ toLandmarkId: null, to: { lat: 28.61, lon: 77.21 } })))
      .rejects.toThrow(TransportInputError);
    await expect(compareLeg(leg({
      fromLandmarkId: null, from: { lat: 13.36, lon: 77.6 },
      toLandmarkId: null, to: { lat: 13.37, lon: 77.6 },
    }))).rejects.toThrow(/service area/);
  });
});
