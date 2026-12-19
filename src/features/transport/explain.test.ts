import { describe, expect, it } from "vitest";
import { City, TransportRequest } from "@/lib/schemas";
import { getLandmarks, getTariffs } from "@/lib/seed/load";
import { compareLeg, explainTransport } from "./index";
import { sumParts } from "./scorer";

const leg = (over: Partial<TransportRequest> = {}) =>
  TransportRequest.parse({ city: "bengaluru", fromLandmarkId: "blr_airport", toLandmarkId: "indiranagar", departAt: "22:00", ...over });

async function both(req: TransportRequest) {
  const compared = await compareLeg(req);
  const explained = await explainTransport(req, { precipProbability: compared.weather.precipProbability });
  return { compared, explained: explained! };
}

describe("How we calculated this", () => {
  it("reproduces the ranked options exactly on the hero leg", async () => {
    for (const departAt of ["22:00", "09:00", "14:30"]) {
      for (const partySize of [1, 4]) {
        const { compared, explained } = await both(leg({ departAt, partySize }));
        expect(explained.options.map((o) => o.id)).toEqual(compared.options.map((o) => o.id));
        for (const o of compared.options) {
          const e = explained.options.find((x) => x.id === o.id)!;
          expect([e.costMinInr, e.costMaxInr, e.minutes, e.co2g, e.score, e.rank]).toEqual([o.costMinInr, o.costMaxInr, o.minutes, o.co2g, o.score, o.rank]);
          // Segment fares are whole rupees and add up to the option's total.
          expect(e.segments.reduce((a, s) => a + s.costMinInr, 0)).toBe(o.costMinInr);
          expect(e.segments.reduce((a, s) => a + s.costMaxInr, 0)).toBe(o.costMaxInr);
          // Score parts add up to the score that decided the order.
          expect(Math.round(sumParts(e.parts) * 10000) / 10000).toBe(o.score);
        }
      }
    }
  });

  it("matches across many cities and landmark pairs", async () => {
    let checked = 0;
    for (const city of City.options) {
      const ls = getLandmarks(city);
      if (ls.length < 4) continue;
      for (const [a, b] of [[0, 1], [1, 3], [2, ls.length - 1]] as const) {
        const req = leg({ city, fromLandmarkId: ls[a].id, toLandmarkId: ls[b].id, departAt: "21:30", partySize: 3 });
        let compared;
        try {
          compared = await compareLeg(req);
        } catch {
          continue; // out-of-range pairs are rejected the same way by both
        }
        const explained = await explainTransport(req, { precipProbability: null });
        if (!compared.options.length) continue;
        for (const o of compared.options) {
          const e = explained!.options.find((x) => x.id === o.id)!;
          expect(e.segments.reduce((s, x) => s + x.costMaxInr, 0)).toBe(o.costMaxInr);
          expect(e.score).toBe(o.score);
        }
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(30);
  });

  it("records the auto meter formula with the night multiplier", async () => {
    const { explained } = await both(leg({ fromLandmarkId: "majestic", toLandmarkId: "mg_road", departAt: "23:00" }));
    const auto = explained.options.find((o) => o.id === "auto")!.segments[0];
    if (auto.calc.kind !== "auto") throw new Error("expected auto calc");
    const t = getTariffs("bengaluru").auto;
    expect(auto.calc.night?.multiplier).toBe(t.night.multiplier);
    // Shown km is rounded to 0.1, so the meter formula on it lands within one 0.05 km step.
    const fromShownKm = (t.baseFareInr + Math.max(0, auto.km - t.baseKm) * t.perKmInr) * t.night.multiplier;
    expect(Math.abs(fromShownKm - auto.calc.perVehicleInr)).toBeLessThanOrEqual(t.perKmInr * 0.05 * t.night.multiplier + 0.5);
    expect(auto.calc.perVehicleInr * auto.calc.vehicles).toBe(auto.costMinInr);
    expect(explained.night).toBe(true);
    expect(explained.weights.safety).toBeGreaterThan(explained.baseWeights.safety);
  });

  it("returns nothing for a same-place trip", async () => {
    expect(await explainTransport(leg({ toLandmarkId: "blr_airport" }), { precipProbability: null })).toBeNull();
  });
});
