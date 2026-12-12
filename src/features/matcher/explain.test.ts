import { describe, expect, it, vi } from "vitest";

const generateReason = vi.fn();
vi.mock("@/lib/ai/client", () => ({ generateReason: (...a: unknown[]) => generateReason(...a) }));

import { budgetBand, explain, templateWhy, validWhy, type WhyFacts } from "./explain";

const facts: WhyFacts = {
  sharedInterests: ["food", "history"], userBudgetBand: "mid-range", companionBudgetBand: "mid-range",
  userStyle: "explorer", companionStyle: "explorer", minutesApart: 5,
};

describe("explain", () => {
  it("bands budgets", () => {
    expect(budgetBand(800)).toBe("shoestring");
    expect(budgetBand(1500)).toBe("mid-range");
    expect(budgetBand(2500)).toBe("comfortable");
    expect(budgetBand(null)).toBeNull();
  });
  it("template mentions shared facts", () => {
    expect(templateWhy(facts)).toBe("You both enjoy food and history, share a mid-range budget and travel explorer-style, and leave 5 min apart.");
    expect(templateWhy({ ...facts, sharedInterests: [], userStyle: null, companionBudgetBand: null, minutesApart: 0 })).toBe(
      "You're on the same route and leave at the same time.",
    );
  });
  it("sends no identifying fields to the LLM", async () => {
    generateReason.mockResolvedValueOnce({ text: "You both love food and history and leave 5 minutes apart.", provider: "x" });
    const r = await explain(facts);
    expect(r.whySource).toBe("llm");
    const { prompt, system } = generateReason.mock.calls[0][0] as { prompt: string; system: string };
    expect(prompt).not.toMatch(/college|name|university|blr_/i);
    expect(system).toBeTruthy();
  });
  it("falls back to template when the LLM fails or throws", async () => {
    generateReason.mockResolvedValueOnce(null);
    expect((await explain(facts)).whySource).toBe("template");
    generateReason.mockRejectedValueOnce(new Error("boom"));
    expect((await explain(facts)).whySource).toBe("template");
  });
  it("rejects invented numbers and safety claims", () => {
    expect(validWhy("Leaving 5 min apart.", facts)).toBe(true);
    expect(validWhy("Save ₹300 together.", facts)).toBe(false);
    expect(validWhy("A safe companion.", facts)).toBe(false);
  });
});
