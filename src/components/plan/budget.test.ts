import { describe, expect, it } from "vitest";
import { budgetPresets, budgetSliderRange, budgetStatus, budgetUsedPct, groupLabel } from "./budget";

describe("budgetStatus", () => {
  it("reports exact overage even inside the API's 10% tolerance", () => {
    expect(budgetStatus(1915, 1800)).toEqual({ kind: "over", overInr: 115 });
  });
  it("handles equality", () => {
    expect(budgetStatus(2600, 2600)).toEqual({ kind: "exact" });
  });
  it("handles under budget", () => {
    expect(budgetStatus(2597, 2600)).toEqual({ kind: "under", leftInr: 3 });
  });
  it("handles a missing budget", () => {
    expect(budgetStatus(2861, null)).toEqual({ kind: "none" });
    expect(budgetStatus(2861, 0)).toEqual({ kind: "none" });
  });
  it("reports infeasible plans far over budget", () => {
    expect(budgetStatus(2925, 1800)).toEqual({ kind: "over", overInr: 1125 });
  });
});

describe("budgetSliderRange", () => {
  it("snaps an off-step budget to the range input's grid", () => {
    expect(budgetSliderRange(3050)).toEqual({ min: 900, max: 4600, step: 100, initialValue: 3100 });
    expect(budgetSliderRange(1975)).toEqual({ min: 600, max: 2950, step: 50, initialValue: 2000 });
  });

  it("keeps tiny positive budgets inside the range", () => {
    expect(budgetSliderRange(1)).toEqual({ min: 50, max: 100, step: 50, initialValue: 50 });
  });
});

describe("budgetUsedPct", () => {
  it("clamps to 0–100 and returns null without a budget", () => {
    expect(budgetUsedPct(1915, 1800)).toBe(100);
    expect(budgetUsedPct(1500, 3000)).toBe(50);
    expect(budgetUsedPct(1500, null)).toBeNull();
  });
});

describe("groupLabel", () => {
  it("pluralises", () => {
    expect(groupLabel(1)).toBe("1 person");
    expect(groupLabel(3)).toBe("3 people");
    expect(groupLabel(0)).toBe("1 person");
  });
});

describe("budgetPresets", () => {
  it("computes Tight (-25%), Yours, and Comfort (+50%) snapped to slider grid", () => {
    expect(budgetPresets(3000)).toEqual([
      { id: "tight", value: 2300 },
      { id: "yours", value: 3000 },
      { id: "comfort", value: 4500 },
    ]);
  });

  it("clamps presets within slider bounds for small budgets", () => {
    const presets = budgetPresets(1000);
    expect(presets).toEqual([
      { id: "tight", value: 750 },
      { id: "yours", value: 1000 },
      { id: "comfort", value: 1500 },
    ]);
  });
});
