import { describe, expect, it } from "vitest";
import { haversineKm } from "./haversine";

describe("haversineKm", () => {
  it("is 0 for the same point", () => {
    expect(haversineKm({ lat: 12.97, lon: 77.59 }, { lat: 12.97, lon: 77.59 })).toBe(0);
  });
  it("matches a known distance (1° latitude ≈ 111.2 km)", () => {
    expect(haversineKm({ lat: 12, lon: 77 }, { lat: 13, lon: 77 })).toBeCloseTo(111.2, 0);
  });
  it("airport → Indiranagar is ~25 km straight-line", () => {
    const d = haversineKm({ lat: 13.1989, lon: 77.7063 }, { lat: 12.9784, lon: 77.6408 });
    expect(d).toBeGreaterThan(23);
    expect(d).toBeLessThan(27);
  });
});
