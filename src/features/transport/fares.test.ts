import { describe, expect, it } from "vitest";
import { getTariffs } from "@/lib/seed/load";
import { cabFare, fareFor, metroFare } from "./fares";

const t = getTariffs("bengaluru");

describe("Bengaluru auto meter (§4.5 #1)", () => {
  it("2 km → ₹36", () => expect(fareFor("bengaluru", "auto", 2, "12:00")).toEqual({ minInr: 36, maxInr: 36, estimated: false }));
  it("5 km → ₹90", () => expect(fareFor("bengaluru", "auto", 5, "12:00").minInr).toBe(90));
  it("5 km at 23:00 → ×1.5 = ₹135", () => expect(fareFor("bengaluru", "auto", 5, "23:00").minInr).toBe(135));
  it("night window starts 22:00 and ends 05:00", () => {
    expect(fareFor("bengaluru", "auto", 5, "21:59").minInr).toBe(90);
    expect(fareFor("bengaluru", "auto", 5, "22:00").minInr).toBe(135);
    expect(fareFor("bengaluru", "auto", 5, "04:59").minInr).toBe(135);
    expect(fareFor("bengaluru", "auto", 5, "05:00").minInr).toBe(90);
  });
  it("under base distance still pays the base fare", () => expect(fareFor("bengaluru", "auto", 0.8, "12:00").minInr).toBe(36));
});

describe("Namma Metro slabs (§4.5 #3)", () => {
  it.each([
    [0.5, 10],
    [2, 10],
    [2.01, 20],
    [4, 20],
    [4.01, 30],
    [6, 30],
    [6.01, 40],
    [10, 50],
    [15, 60],
    [25, 80],
    [25.01, 90],
    [60, 90],
  ])("%s km → ₹%s", (km, fare) => {
    expect(metroFare(t, km).fareInr).toBe(fare);
    expect(fareFor("bengaluru", "metro", km, "12:00").minInr).toBe(fare);
  });
  it("metro fares are labelled estimated (conflicting sources)", () => expect(fareFor("bengaluru", "metro", 3, "12:00").estimated).toBe(true));
});

describe("cab band surge cap (§4.5 #4)", () => {
  const formulaHigh = (km: number, min: number) => t.cab.baseInr[1] + km * t.cab.perKmInr[1] + min * t.cab.perMinInr[1];
  it.each([
    [5, 20, "12:00", 1.3],
    [35, 60, "22:00", 1.2],
    [12, 50, "09:00", 2.0],
    [12, 30, "03:00", 1.0],
  ])("%s km / %s min at %s: max ≤ 2 × base-formula high band, min ≤ max", (km, min, at, mult) => {
    const f = cabFare(t, km, at, min, mult);
    expect(f.maxInr).toBeLessThanOrEqual(Math.round(2 * formulaHigh(km, min)));
    expect(f.minInr).toBeLessThanOrEqual(f.maxInr);
    expect(Number.isInteger(f.minInr) && Number.isInteger(f.maxInr)).toBe(true);
  });
  it("fareFor cab is always an estimated band", () => {
    const f = fareFor("bengaluru", "cab", 10, "14:00");
    expect(f.estimated).toBe(true);
    expect(f.maxInr).toBeGreaterThan(f.minInr);
  });
});

describe("other modes", () => {
  it("walk is free", () => expect(fareFor("bengaluru", "walk", 2, "12:00")).toEqual({ minInr: 0, maxInr: 0, estimated: false }));
  it("bus is an estimate, capped", () => {
    const f = fareFor("bengaluru", "bus", 100, "12:00");
    expect(f.estimated).toBe(true);
    expect(f.minInr).toBeLessThanOrEqual(t.bus.capInr);
  });
  it("cities with unverified auto tariffs are flagged estimated", () => expect(fareFor("varanasi", "auto", 5, "12:00").estimated).toBe(true));
  it("bad km never yields NaN", () => expect(Number.isNaN(fareFor("bengaluru", "auto", Number.NaN, "12:00").minInr)).toBe(false));
});
