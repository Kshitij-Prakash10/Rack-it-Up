import { describe, expect, it } from "vitest";
import { computeSplit } from "./split";

const base = { vehicle: "cab" as const, fareMinInr: 1000, fareMaxInr: 1501, bestSoloOptionLabel: "Airport bus", bestSoloInr: 300 };

describe("computeSplit", () => {
  it("rounds per-head up (ceil)", () => {
    const s = computeSplit({ ...base, companions: 2 });
    expect(s.riders).toBe(3);
    expect(s.perHeadMinInr).toBe(334);
    expect(s.perHeadMaxInr).toBe(501);
    expect(s.totalFareMinInr).toBe(1000);
  });
  it("caps riders at vehicle capacity (auto 3, cab 4)", () => {
    expect(computeSplit({ ...base, companions: 5 }).riders).toBe(4);
    expect(computeSplit({ ...base, vehicle: "auto", companions: 5 }).riders).toBe(3);
  });
  it("solo rider when no companions", () => {
    const s = computeSplit({ ...base, companions: 0 });
    expect(s.riders).toBe(1);
    expect(s.perHeadMaxInr).toBe(1501);
    expect(s.cheaperThanSolo).toBe(false);
  });
  it("cheaperThanSolo compares per-head midpoint with best solo", () => {
    const s = computeSplit({ ...base, companions: 3, bestSoloInr: 400 });
    // per head 250..376 → midpoint 313 < 400
    expect(s.cheaperThanSolo).toBe(true);
    expect(computeSplit({ ...base, companions: 3, bestSoloInr: 313 }).cheaperThanSolo).toBe(false);
  });
});
