import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
// No LLM in tests: the client returns null, so parse and plan take the rule-based fallback.
vi.mock("@/lib/ai/client", () => ({ generateStructured: async () => null, generateReason: async () => null }));
import { buildPlan, parseRequest } from "@/features/planner";
import { HOME_EXAMPLES, planHref } from "./examples";

describe("homepage example prompts (fallback planner)", () => {
  it("includes at least one city other than Bengaluru", () => {
    expect(HOME_EXAMPLES.length).toBeGreaterThanOrEqual(3);
    expect(HOME_EXAMPLES.some((e) => (e.city as string) !== "bengaluru")).toBe(true);
    expect(new Set(HOME_EXAMPLES.map((e) => e.id)).size).toBe(HOME_EXAMPLES.length);
  });

  it.each(HOME_EXAMPLES.map((e) => [e.prompt, e.city] as const))("%s plans %s", async (prompt, city) => {
    const { constraints, source } = await parseRequest({ text: prompt, city: null });
    expect(source).toBe("fallback");
    expect(constraints.city).toBe(city);
    const { itinerary } = await buildPlan(constraints);
    expect(itinerary.city).toBe(city);
    expect(itinerary.items.filter((i) => i.kind === "visit").length).toBeGreaterThan(0);
    expect(itinerary.totals.totalInr).toBeGreaterThan(0);
    expect(itinerary.totals.totalInr).toBeLessThanOrEqual(constraints.budgetInr ?? Infinity);
    expect(itinerary.warnings.join(" ")).not.toMatch(/omitted/i);
  });

  it("links to the plan page with the prompt encoded", () => {
    expect(planHref("2 days in Jaipur, ₹4000")).toBe("/plan?q=2%20days%20in%20Jaipur%2C%20%E2%82%B94000");
  });
});
