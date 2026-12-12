import { describe, expect, it } from "vitest";
import { budgetStatus, budgetUsedPct, groupLabel } from "./budget";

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
