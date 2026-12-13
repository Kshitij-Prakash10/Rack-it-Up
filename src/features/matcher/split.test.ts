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
  it("cheaperThanSolo needs the per-head high end below the best solo fare", () => {
    // 4 riders: per head 250..376
    expect(computeSplit({ ...base, companions: 3, bestSoloInr: 400 }).cheaperThanSolo).toBe(true);
    // midpoint 313 < 350, but the high end 376 is not: a straddling range is not "cheaper"
    expect(computeSplit({ ...base, companions: 3, bestSoloInr: 350 }).cheaperThanSolo).toBe(false);
    expect(computeSplit({ ...base, companions: 3, bestSoloInr: 376 }).cheaperThanSolo).toBe(false);
    expect(computeSplit({ ...base, companions: 3, bestSoloInr: 377 }).cheaperThanSolo).toBe(true);
  });
  it("auto (capacity 3): 3 companions split 3 ways and expose riders", () => {
    const s = computeSplit({ ...base, vehicle: "auto", fareMinInr: 300, fareMaxInr: 450, companions: 3, bestSoloInr: 200 });
    expect(s.riders).toBe(3);
    expect(s.perHeadMinInr).toBe(100);
    expect(s.perHeadMaxInr).toBe(150);
    expect(s.cheaperThanSolo).toBe(true);
  });
  it("cab (capacity 4): 3 companions split 4 ways; 2 companions split 3 ways", () => {
    const four = computeSplit({ ...base, fareMinInr: 788, fareMaxInr: 2137, companions: 3, bestSoloInr: 328 });
    expect(four.riders).toBe(4);
    expect(four.perHeadMinInr).toBe(197);
    expect(four.perHeadMaxInr).toBe(535);
    expect(four.cheaperThanSolo).toBe(false);
    expect(computeSplit({ ...base, companions: 2 }).riders).toBe(3);
  });
});
