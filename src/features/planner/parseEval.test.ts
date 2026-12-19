import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/ai/client", () => ({ generateStructured: async () => null }));
const { runParseEval } = await import("./parseEval");

describe("parser test set", () => {
  it("scores every stated field", () => {
    const r = runParseEval();
    console.info(`[parse eval] ${r.correct}/${r.checks} fields, ${r.fullyCorrect}/${r.cases} messages fully right`);
    for (const m of r.misses) console.info(`  miss ${m.field}: ${JSON.stringify(m.got)} ≠ ${JSON.stringify(m.expected)} — ${m.text}`);
    expect(r.cases).toBe(50);
    expect(r.checks).toBe(163);
    expect(r.correct + r.misses.length).toBe(r.checks);
    // Regression guard: the no-AI path must keep reading at least 90% of stated fields.
    expect(r.correct / r.checks).toBeGreaterThanOrEqual(0.9);
  });
});
