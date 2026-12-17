import { describe, expect, it } from "vitest";
import { buildHeroScenarios } from "./heroScenarios";

describe("buildHeroScenarios", () => {
  it("computes real Afternoon, Night, and Rain scenarios from cached Bengaluru routes", async () => {
    const scenarios = await buildHeroScenarios();
    expect(scenarios.day.options.length).toBe(3);
    expect(scenarios.night.options.length).toBe(3);
    expect(scenarios.rain.options.length).toBe(3);

    // Every scenario has a single winning pick and a non-empty scorer reason.
    for (const s of Object.values(scenarios)) {
      expect(s.options.filter((o) => o.winner)).toHaveLength(1);
      expect(s.reason.length).toBeGreaterThan(10);
      expect(s.options.every((o) => o.costMinInr >= 0 && o.minutes > 0)).toBe(true);
    }

    // Rain scenario triggers rain penalty on rain-exposed options (e.g. auto/walk).
    expect(scenarios.rain.options.some((o) => o.hasRainPenalty)).toBe(true);
    expect(scenarios.day.options.some((o) => o.hasRainPenalty)).toBe(false);
  });
});
