import { afterEach, describe, expect, it, vi } from "vitest";
import { TransportRequest } from "@/lib/schemas";
import { buildFacts } from "./facts";
import { makeValidator, numbersIn, templateReason } from "./reason";
import { compareLeg } from "./index";

const hero = (departAt = "22:00", preference: TransportRequest["preference"] = "balanced") =>
  TransportRequest.parse({ city: "bengaluru", fromLandmarkId: "blr_airport", toLandmarkId: "indiranagar", departAt, preference });

afterEach(() => {
  vi.doUnmock("@/lib/ai/client");
  vi.resetModules();
});

describe("grounded reason", () => {
  it("numbersIn strips commas and currency", () => {
    expect(numbersIn("₹1,290 est., 93 min, 1.5x")).toEqual(["1290", "93", "1.5"]);
  });

  it("validator rejects numbers not in facts and banned claims", () => {
    const v = makeValidator(["recommended: Airport bus + auto, ₹328 est., 93 min"]);
    expect(v("Airport bus + auto costs ₹328 est. and takes 93 min.")).toBe(true);
    expect(v("Airport bus + auto costs ₹300 and takes 93 min.")).toBe(false);
    expect(v("Cab is guaranteed and uses live traffic.")).toBe(false);
  });

  it("template reason uses only numbers from the facts and names the runner-up", async () => {
    for (const [at, pref] of [["22:00", "balanced"], ["03:00", "fastest"], ["09:00", "cheapest"]] as const) {
      const r = await compareLeg(hero(at, pref));
      expect(r.reasonSource).toBe("template");
      expect(makeValidator(r.facts)(r.reason)).toBe(true);
      const runner = r.options.filter((o) => !o.excluded)[1];
      expect(r.reason).toContain(runner.label);
      expect(r.reason).toContain(r.options[0].label);
    }
  });

  it("night template explains skipped long walks", async () => {
    const r = await compareLeg(TransportRequest.parse({ city: "bengaluru", fromLandmarkId: "cubbon_park", toLandmarkId: "mg_road", departAt: "22:30" }));
    const walk = r.options.find((o) => o.id === "walk")!;
    expect(walk.penalties.nightWalk).toBeGreaterThan(0);
    expect(r.facts.some((f) => f.startsWith("night:") && f.includes("Walk"))).toBe(true);
    expect(templateReason(r.options, { departAt: "22:30", preference: "balanced", night: true, precipProbability: null })).toMatch(/walk/i);
  });

  it("facts mention the recommended option first-class", async () => {
    const r = await compareLeg(hero());
    const facts = buildFacts(r.options, { departAt: "22:00", preference: "balanced", night: true, precipProbability: null });
    expect(facts[1]).toMatch(/^recommended: /);
  });

  it("withReason uses the LLM when it returns a valid reason, template when it returns null", async () => {
    const gen = vi.fn().mockResolvedValue({ text: "Mocked grounded reason.", provider: "mock" });
    vi.doMock("@/lib/ai/client", () => ({ generateReason: gen }));
    const { compareLeg: fresh } = await import("./index");
    const r = await fresh(hero(), { withReason: true });
    expect(r.reasonSource).toBe("llm");
    expect(r.reason).toBe("Mocked grounded reason.");
    expect(gen.mock.calls[0][0].prompt).toContain("recommended:");

    gen.mockResolvedValueOnce(null);
    const r2 = await fresh(hero("21:00"), { withReason: true });
    expect(r2.reasonSource).toBe("template");
  });

  it("withReason without any LLM key (real client) falls back to the template quickly", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const t0 = Date.now();
    const r = await compareLeg(hero("22:15"), { withReason: true });
    expect(r.reasonSource).toBe("template");
    expect(Date.now() - t0).toBeLessThan(3000);
  });
});
