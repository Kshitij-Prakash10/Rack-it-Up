import { describe, expect, it } from "vitest";
import { formatKmShort, haversineKm, layoutSchematic, niceScaleKm, truncateLabel } from "./geometry";

const mgRoad = { lat: 12.9756, lon: 77.6066 };
const airport = { lat: 13.1989, lon: 77.7068 };

describe("haversineKm", () => {
  it("is zero for the same point and symmetric", () => {
    expect(haversineKm(mgRoad, mgRoad)).toBe(0);
    expect(haversineKm(mgRoad, airport)).toBeCloseTo(haversineKm(airport, mgRoad), 9);
  });
  it("matches the known MG Road to airport crow-fly distance (~27 km)", () => {
    const km = haversineKm(mgRoad, airport);
    expect(km).toBeGreaterThan(26);
    expect(km).toBeLessThan(28);
  });
  it("gives ~111 km per degree of latitude", () => {
    expect(haversineKm({ lat: 0, lon: 0 }, { lat: 1, lon: 0 })).toBeCloseTo(111.19, 1);
  });
});

describe("layoutSchematic", () => {
  const W = 320;
  const H = 200;
  const P = 40;

  it("keeps north up and east right", () => {
    const l = layoutSchematic(mgRoad, airport, W, H, P);
    expect(l.to.y).toBeLessThan(l.from.y); // airport is north
    expect(l.to.x).toBeGreaterThan(l.from.x); // and east
  });

  it("fits both points inside the padded box and centres them", () => {
    for (const [a, b] of [
      [mgRoad, airport],
      [airport, mgRoad],
      [{ lat: 12.9, lon: 77.5 }, { lat: 12.9, lon: 77.7 }], // due east
      [{ lat: 12.9, lon: 77.5 }, { lat: 13.2, lon: 77.5 }], // due north
    ]) {
      const l = layoutSchematic(a, b, W, H, P);
      for (const p of [l.from, l.to]) {
        expect(p.x).toBeGreaterThanOrEqual(P - 1e-6);
        expect(p.x).toBeLessThanOrEqual(W - P + 1e-6);
        expect(p.y).toBeGreaterThanOrEqual(P - 1e-6);
        expect(p.y).toBeLessThanOrEqual(H - P + 1e-6);
      }
      expect((l.from.x + l.to.x) / 2).toBeCloseTo(W / 2, 6);
      expect((l.from.y + l.to.y) / 2).toBeCloseTo(H / 2, 6);
    }
  });

  it("uses one scale on both axes, so drawn length matches the crow-fly distance", () => {
    const l = layoutSchematic(mgRoad, airport, W, H, P);
    const drawn = Math.hypot(l.to.x - l.from.x, l.to.y - l.from.y);
    expect(drawn / l.unitsPerKm).toBeCloseTo(haversineKm(mgRoad, airport), 0);
  });

  it("returns a round scale bar no wider than 30% of the box", () => {
    const l = layoutSchematic(mgRoad, airport, W, H, P);
    expect([0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100]).toContain(l.scaleKm);
    expect(l.scaleUnits).toBeLessThanOrEqual(W * 0.3);
    expect(l.scaleUnits).toBeCloseTo(l.scaleKm * l.unitsPerKm, 9);
  });

  it("handles identical points without NaN", () => {
    const l = layoutSchematic(mgRoad, mgRoad, W, H, P);
    expect(l.from).toEqual({ x: W / 2, y: H / 2 });
    expect(l.to).toEqual({ x: W / 2, y: H / 2 });
    expect(Number.isFinite(l.unitsPerKm)).toBe(true);
    expect(Number.isFinite(l.scaleUnits)).toBe(true);
  });
});

describe("niceScaleKm", () => {
  it("picks the largest round step that fits", () => {
    expect(niceScaleKm(10, 96)).toBe(5);
    expect(niceScaleKm(10, 100)).toBe(10);
    expect(niceScaleKm(1, 96)).toBe(50);
  });
  it("falls back to the smallest step for bad input", () => {
    expect(niceScaleKm(0, 96)).toBe(0.05);
    expect(niceScaleKm(Number.NaN, 96)).toBe(0.05);
  });
});

describe("formatKmShort / truncateLabel", () => {
  it("formats distances deterministically", () => {
    expect(formatKmShort(0.234)).toBe("230 m");
    expect(formatKmShort(0.001)).toBe("10 m");
    expect(formatKmShort(9.44)).toBe("9.4 km");
    expect(formatKmShort(26.6)).toBe("27 km");
  });
  it("truncates long names with an ellipsis", () => {
    expect(truncateLabel("MG Road")).toBe("MG Road");
    const t = truncateLabel("Kempegowda International Airport Terminal 2", 20);
    expect(t.length).toBe(20);
    expect(t.endsWith("…")).toBe(true);
  });
});
