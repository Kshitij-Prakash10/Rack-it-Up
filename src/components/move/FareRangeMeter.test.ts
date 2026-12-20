import { describe, expect, it } from "vitest";
import { computeMeterLayout } from "./FareRangeMeter";

describe("computeMeterLayout", () => {
  it("marks quote within range with zero difference", () => {
    const m = computeMeterLayout(150, 220, 180);
    expect(m.position).toBe("within");
    expect(m.diffInr).toBe(0);
    expect(m.quotePct).toBeGreaterThanOrEqual(m.bandLeftPct);
    expect(m.quotePct).toBeLessThanOrEqual(m.bandLeftPct + m.bandWidthPct);
  });

  it("marks quote above expectedMax with exact positive difference", () => {
    const m = computeMeterLayout(150, 220, 350);
    expect(m.position).toBe("above");
    expect(m.diffInr).toBe(130);
    expect(m.quotePct).toBeGreaterThan(m.bandLeftPct + m.bandWidthPct - 1);
  });

  it("marks quote below expectedMin with exact negative difference", () => {
    const m = computeMeterLayout(150, 220, 100);
    expect(m.position).toBe("below");
    expect(m.diffInr).toBe(-50);
    expect(m.quotePct).toBeLessThan(m.bandLeftPct);
  });

  it("handles equal expected min and max safely", () => {
    const m = computeMeterLayout(120, 120, 120);
    expect(m.position).toBe("within");
    expect(m.bandWidthPct).toBeGreaterThanOrEqual(4);
    expect(m.scaleMax).toBeGreaterThan(m.scaleMin);
  });
});
