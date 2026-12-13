import { afterEach, describe, expect, it, vi } from "vitest";
import { TransportRequest } from "@/lib/schemas";
import { buildFacts } from "./facts";
import { makeValidator, numbersIn } from "./reason";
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
    const v = makeValidator([
      "recommended: Airport bus + auto, ₹328 est., 93 min",
      "option 2: Cab (app), ₹788–₹2,137 est., 60 min",
      "runner-up: Cab (app) is 33 min faster and ₹1,135 more than Airport bus + auto",
    ]);
    expect(v("Airport bus + auto costs ₹328 est. and takes 93 min.")).toBe(true);
    expect(v("Cab takes 33 min less than the Airport bus + auto.")).toBe(true);
    expect(v("Cab is 33 min faster than the Airport bus + auto.")).toBe(true);
    expect(v("Cab costs ₹788–2,137 est. and takes 60 minutes.")).toBe(true);
    expect(v("Airport bus + auto costs ₹300 and takes 93 min.")).toBe(false);
    expect(v("Cab costs ₹328.")).toBe(false);
    expect(v("Cab takes 93 min.")).toBe(false);
    expect(v("Cab takes 33 min.")).toBe(false);
    expect(v("Cab is 33 min faster than Airport bus + auto, which costs ₹788.")).toBe(false);
    expect(v("Airport bus + auto is safest.")).toBe(false);
    expect(v("Airport bus + auto is safe.")).toBe(false);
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

  it("night template explains only a ranked long walk and uses kilometres", async () => {
    const r = await compareLeg(TransportRequest.parse({ city: "bengaluru", fromLandmarkId: "vidhana_soudha", toLandmarkId: "mg_road", departAt: "22:30" }));
    const walk = r.options.find((o) => o.id === "walk")!;
    expect(walk.excluded).toBe(false);
    expect(walk.penalties.nightWalk).toBeGreaterThan(0);
    expect(r.facts.some((f) => f.startsWith("night:") && f.includes("Walk"))).toBe(true);
    expect(r.reason).toMatch(/\d+\.\d km walk/i);

    const excluded = await compareLeg(TransportRequest.parse({
      city: "bengaluru", fromLandmarkId: "mg_road", toLandmarkId: "indiranagar", departAt: "22:30",
    }));
    expect(excluded.options.find((o) => o.id === "walk")?.excluded).toBe(true);
    expect(excluded.reason).not.toMatch(/km walk/);
  });

  it("template identifies the requested priority without using superlatives it cannot verify", async () => {
    const nightRules = await compareLeg(hero("22:00", "safest"));
    expect(nightRules.reason).toContain("ranks best on the night rules");
    expect(nightRules.reason).not.toMatch(/\bsaf(e|est|ety)\b/i);
    const greenest = await compareLeg(hero("22:00", "greenest"));
    expect(greenest.reason).toContain("lowest CO2");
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

describe("two-sentence reason format (night airport leg)", () => {
  const facts = [
    "preference: balanced, departing 22:00",
    "recommended: Airport bus + auto, ₹338 est., 95 min, 0 m walking, 693 g CO2",
    "option 2: Cab (app), ₹795–₹2,151 est., 50 min, 0 m walking",
    "runner-up: Cab (app) is 45 min faster and ₹1,135 more than Airport bus + auto",
    "night: Airport bus + auto runs less often late, so waits are longer",
    "est. traffic: road trips take 1.2x free-flow time at 22:00",
    "rain: 0% chance of rain",
    "fares marked est. are estimates; cab fares vary with surge",
  ];
  const valid = makeValidator(facts);

  it("accepts the format the prompt asks for", () => {
    expect(valid("Airport bus + auto wins at ₹338 est. and 95 min, despite running less often late at night. Cab (app) is 45 min faster and ₹1,135 more than Airport bus + auto.")).toBe(true);
  });

  it("rejects mixing both options' numbers in one sentence, or flipping the comparison", () => {
    expect(valid("Airport bus + auto wins because it costs ₹338 est., which is ₹1,135 less than the Cab (app).")).toBe(false);
    expect(valid("Airport bus + auto wins at ₹338 est. Cab (app) lost because it takes 45 min longer than Airport bus + auto.")).toBe(false);
  });
});
