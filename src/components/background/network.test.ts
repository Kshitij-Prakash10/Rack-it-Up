import { describe, expect, it } from "vitest";
import { buildNetwork, lineLength, pointAt } from "./network";

describe("background transit map", () => {
  it("draws the same map for the same screen and spans it edge to edge", () => {
    for (const [w, h] of [[390, 844], [1440, 900]]) {
      const net = buildNetwork(w, h);
      expect(net).toEqual(buildNetwork(w, h));
      for (const l of net.lines) {
        expect(l.points[0].x).toBeLessThan(0);
        expect(l.points.at(-1)!.x).toBeGreaterThan(w);
        expect(l.stations.length).toBeGreaterThan(1);
      }
    }
  });

  it("finds points along a line and stops at its end", () => {
    const points = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
    expect(lineLength(points)).toBe(20);
    expect(pointAt(points, 5)).toMatchObject({ x: 5, y: 0 });
    expect(pointAt(points, 15)).toMatchObject({ x: 10, y: 5 });
    expect(pointAt(points, 99)).toMatchObject({ x: 10, y: 10 });
  });
});
