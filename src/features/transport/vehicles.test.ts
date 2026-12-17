import { describe, expect, it } from "vitest";
import { TransportRequest, type TransportOption } from "@/lib/schemas";
import { getLandmarks } from "@/lib/seed/load";
import { chooseReachJourney, quickestWithin, reachWithin, ReachRequest } from "./reach";
import { cheapestByVehicle, checkFare, fareCheck, FareCheckRequest, vehicleFares } from "./vehicles";

const option = (id: string, cost: number, minutes: number, extra: Partial<TransportOption> = {}): TransportOption => ({
  id, label: id, modes: [], segments: [], costMinInr: cost, costMaxInr: cost, costEstimated: true, minutes, minutesFreeFlow: minutes, trafficMultiplier: 1,
  walkMeters: 0, co2g: 0, co2Estimated: false, penalties: { nightWalk: 0, nightBus: 0, rain: 0 }, score: 0, rank: 1, excluded: false, excludedReason: null, sources: [], ...extra,
});
const leg = { city: "bengaluru" as const, fromLandmarkId: "mg_road", toLandmarkId: "indiranagar", departAt: "18:30" };

describe("cheapest fare per vehicle", () => {
  const now = [option("cab", 300, 20), option("auto", 120, 18), option("bus", 20, 45), option("walk", 0, 60, { excluded: true, excludedReason: "too far" })];

  it("lists every vehicle, usable ones first by fare, and says what is missing", () => {
    const r = vehicleFares(now, [], "18:00", 2);
    expect(r.vehicles.map((v) => v.vehicle)).toEqual(["bus", "auto", "cab", "walk", "metro"]);
    expect(r.vehicles.find((v) => v.vehicle === "walk")).toMatchObject({ available: false, reason: "too far" });
    expect(r.vehicles.find((v) => v.vehicle === "metro")).toMatchObject({ ride: null, available: false });
    expect(r).toMatchObject({ cheapest: "bus", fastest: "auto" });
  });

  it("splits the fare per head, rounding up", () => {
    const cab = vehicleFares([option("cab", 100, 20)], [], "18:00", 3).vehicles[0];
    expect(cab.ride).toMatchObject({ costMinInr: 100, perHeadMinInr: 34 });
  });

  it("never calls walking the cheapest ride", () => {
    const r = vehicleFares([option("walk", 0, 12), option("auto", 36, 9)], [], "10:00", 1);
    expect(r).toMatchObject({ cheapest: "auto", fastest: "auto" });
  });

  it("suggests the nearest hour among the clearly cheaper ones", () => {
    const hour = (at: string, cab: number) => ({ at, options: [option("cab", cab, 20), option("bus", 15, 40)] });
    const r = vehicleFares(now, [hour("11:00", 200), hour("21:00", 205), hour("19:00", 295)], "18:00", 1);
    expect(r.vehicles.find((v) => v.vehicle === "cab")?.cheaperAt).toEqual({ at: "21:00", inrSaved: 95 });
    expect(r.vehicles.find((v) => v.vehicle === "bus")?.cheaperAt).toBeNull();
  });

  it("works on a real trip and keeps night rules", async () => {
    const r = await cheapestByVehicle(TransportRequest.parse({ ...leg, safety: "high" }));
    expect(r.vehicles).toHaveLength(5);
    expect(r.cheapest).not.toBeNull();
    for (const v of r.vehicles) if (v.cheaperAt) expect(v.cheaperAt.at < "21:00" && v.cheaperAt.at >= "06:00").toBe(true);
  });
});

describe("fare check", () => {
  it("allows some room around the meter fare, then grades the rest", () => {
    const meter = { costMinInr: 100, costMaxInr: 100 };
    expect(checkFare(meter, "auto", 80)).toMatchObject({ verdict: "below", overInr: 0 });
    expect(checkFare(meter, "auto", 110)).toMatchObject({ verdict: "fair", expectedMinInr: 90, expectedMaxInr: 115 });
    expect(checkFare(meter, "auto", 140)).toMatchObject({ verdict: "above", overInr: 25 });
    expect(checkFare(meter, "auto", 250).verdict).toBe("far_above");
    expect(checkFare({ costMinInr: 135, costMaxInr: 308 }, "cab", 300).verdict).toBe("fair");
  });

  it("has no answer where the vehicle isn't offered, and rejects nonsense", async () => {
    const airport = getLandmarks("bengaluru").find((l) => l.kind === "airport")!;
    expect(await fareCheck(FareCheckRequest.parse({ ...leg, fromLandmarkId: airport.id, vehicle: "auto", quotedInr: 500 }))).toBeNull();
    expect(await fareCheck(FareCheckRequest.parse({ ...leg, vehicle: "auto", quotedInr: 500 }))).toMatchObject({ verdict: "far_above" });
    expect(FareCheckRequest.safeParse({ ...leg, vehicle: "auto", quotedInr: 0 }).success).toBe(false);
  });
});

describe("places within a budget", () => {
  it("only counts a ride when its whole fare range fits", () => {
    const options = [option("cab", 80, 10, { costMaxInr: 160 }), option("auto", 90, 15), option("bus", 15, 40), option("walk", 0, 5, { excluded: true })];
    expect(quickestWithin(options, 100)?.id).toBe("auto");
    expect(quickestWithin(options, 20)?.id).toBe("bus");
    expect(quickestWithin([option("cab", 80, 10)], 20)).toBeNull();
  });

  it("finds more places as the budget grows, quickest first", async () => {
    const ask = (maxInr: number) => reachWithin({ city: "bengaluru", fromLandmarkId: "mg_road", departAt: "10:00", maxInr, partySize: 1, safety: "standard" });
    const [small, large] = [await ask(20), await ask(300)];
    expect(large.places.length).toBeGreaterThan(small.places.length);
    expect(large.total).toBe(small.total);
    expect(small.places.every((p) => p.costMaxInr <= 20)).toBe(true);
    const minutes = large.places.map((p) => p.minutes);
    expect(minutes).toEqual([...minutes].sort((a, b) => a - b));
    await expect(reachWithin({ city: "bengaluru", fromLandmarkId: "nowhere", departAt: "10:00", maxInr: 50, partySize: 1, safety: "standard" })).rejects.toThrow("Unknown");
  });
});

describe("budget explorer constraints", () => {
  it("pairs directional options at the exact limits, rather than doubling the outbound", () => {
    const outbound = [option("auto", 90, 15), option("bus", 25, 20)];
    const inbound = [option("cab", 100, 10), option("metro", 55, 25)];
    const result = chooseReachJourney(outbound, inbound, { maxInr: 80, maxMinutes: 45 }, 30);
    expect(result.journey).toMatchObject({ outbound: { id: "bus" }, inbound: { id: "metro" } });
    expect(chooseReachJourney(outbound, inbound, { maxInr: 79 }, 30).failure).toBe("budget");
    expect(chooseReachJourney(outbound, inbound, { maxInr: 80, maxMinutes: 44 }, 30).failure).toBe("duration");
  });

  it("filters excluded rides, return departure conflicts and walking constraints", () => {
    const outbound = [option("metro", 20, 20, { walkMeters: 600 })];
    const inbound = [option("metro", 20, 20, { walkMeters: 500 })];
    expect(chooseReachJourney(outbound, inbound, { maxInr: 50 }, 20).failure).toBe("return-time");
    expect(chooseReachJourney(outbound, inbound, { maxInr: 50, walking: "limited" }, 30).failure).toBe("walking");
    expect(chooseReachJourney(outbound, inbound.map((ride) => ({ ...ride, excluded: true })), { maxInr: 50 }, 30).failure).toBe("unavailable");
    expect(chooseReachJourney([option("walk", 0, 10)], null, { maxInr: 0, walking: "no-walk-only" }, Infinity).failure).toBe("walking");
    expect(chooseReachJourney([option("walk", 0, 10)], null, { maxInr: 0 }, Infinity).journey?.outbound.id).toBe("walk");
  });

  it.each([1, 2, 6])("fits both directions for a party of %i and reruns night constraints", async (partySize) => {
    const r = await reachWithin(ReachRequest.parse({
      city: "bengaluru", fromLandmarkId: "mg_road", departAt: "19:00", returnAt: "22:00",
      maxInr: 150, maxMinutes: 60, safety: "high", partySize,
    }));
    expect(r.places.length).toBeGreaterThan(0);
    for (const place of r.places) {
      expect(place.inbound?.nightRules).toBe(true);
      expect(place.costMaxInr).toBe(place.outbound.costMaxInr + place.inbound!.costMaxInr);
      expect(place.costMaxInr).toBeLessThanOrEqual(150);
      expect(place.minutes).toBeLessThanOrEqual(60);
    }
  });

  it("validates same-day return departure and legacy request shape", async () => {
    const request = ReachRequest.parse({ city: "bengaluru", fromLandmarkId: "mg_road", departAt: "22:00", maxInr: 20 });
    expect(request).toMatchObject({ partySize: 1, safety: "standard" });
    await expect(reachWithin({ ...request, returnAt: "00:30" })).rejects.toThrow("same day");
  });

  it("reports model evidence and night adjustment for an auto quote", async () => {
    const r = await fareCheck(FareCheckRequest.parse({ ...leg, departAt: "22:00", vehicle: "auto", quotedInr: 200 }));
    expect(r).toMatchObject({ vehicle: "auto", quotedInr: 200, model: { factor: 1.5, base: 36 } });
    expect(r?.model?.sources.length).toBeGreaterThan(0);
    expect(r?.overInr).toBe(Math.max(0, 200 - r!.expectedMaxInr));
  });
});
