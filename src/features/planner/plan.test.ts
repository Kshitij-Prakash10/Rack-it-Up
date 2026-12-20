import { beforeEach, describe, expect, it, vi } from "vitest";
import { PlanResponse, RebudgetResponse, type LlmItineraryDraft } from "@/lib/schemas";

const generateStructured = vi.fn();
vi.mock("@/lib/ai/client", () => ({
  generateStructured: (...a: unknown[]) => generateStructured(...a),
  generateReason: async () => null,
}));

const { buildPlan, finalizeDraft, seedFor } = await import("./plan");
const { parseRequest } = await import("./parse");
const { rebudget } = await import("./rebudget");
const { defaultAlternatives } = await import("./alternatives");
const AIRPORT_HERO = "Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye";

async function priyaPlan() {
  const { constraints } = await parseRequest({ text: "Kal Bangalore ghoomna hai, budget 3000, raat ko safe travel chahiye", city: null });
  return buildPlan(constraints);
}

describe("buildPlan (template fallback)", () => {
  beforeEach(() => generateStructured.mockReset().mockResolvedValue(null));

  it("Priya: schema-valid 2-day plan, totals = sum of parts", async () => {
    const r = await priyaPlan();
    expect(PlanResponse.safeParse(r).success).toBe(true);
    expect(r.source).toBe("fallback");
    const it = r.itinerary;
    expect(it.days).toBe(2);
    expect(new Set(it.items.map((i) => i.day))).toEqual(new Set([1, 2]));
    const acts = it.items.reduce((s, i) => s + (i.estCostInr ?? 0), 0);
    const transport = it.legs.reduce((s, l) => s + l.costInr, 0);
    expect(it.totals.activitiesInr).toBe(acts);
    expect(it.totals.transportInr).toBe(transport);
    expect(it.totals.totalInr).toBe(acts + transport);
    expect(it.totals.co2g).toBe(it.legs.reduce((s, l) => s + l.co2g, 0));
    expect(it.totals.co2AllCabG).toBeGreaterThanOrEqual(it.totals.co2g);
    expect(it.withinBudget).toBe(it.totals.totalInr <= 3000);
    expect(it.legs.length).toBeGreaterThan(0);
    // night legs with safety high: no bus, no >500 m walk segment
    for (const l of it.legs.filter((x) => x.departAt >= "21:00")) expect(l.chosenMode).not.toBe("bus");
  });

  it("opens the airport hero at or below ₹3,000 with consistent alternative prices", async () => {
    const { constraints } = await parseRequest({ text: AIRPORT_HERO, city: null });
    const { itinerary, source } = await buildPlan(constraints);
    expect(source).toBe("fallback");
    expect(itinerary.legs[0]).toMatchObject({ day: 1, fromLandmarkId: "blr_airport", toLandmarkId: "indiranagar", departAt: "22:00" });
    expect(itinerary.totals.totalInr).toBeLessThanOrEqual(3000);
    expect(itinerary.withinBudget).toBe(true);
    for (const leg of itinerary.legs) {
      const options = defaultAlternatives(leg, { city: itinerary.city, partySize: constraints.partySize });
      expect(options.find((option) => option.optionId === leg.chosenOptionId)?.costInr).toBe(leg.costInr);
    }
    expect(rebudget({ itinerary, newBudgetInr: 3000, preference: constraints.preference })).toEqual({
      itinerary, diff: [], savedInr: 0, feasible: true,
    });
  });

  it("auto-fits an over-budget airport plan and reports the changed rides", async () => {
    const { constraints } = await parseRequest({ text: AIRPORT_HERO, city: null });
    const { itinerary } = await buildPlan({ ...constraints, budgetInr: 2700 });
    expect(itinerary.totals.totalInr).toBeLessThanOrEqual(2700);
    expect(itinerary.withinBudget).toBe(true);
    expect(itinerary.warnings).toContainEqual(expect.stringMatching(/Adjusted \d+ rides? to fit your ₹2,700 budget\./));
  });

  it("reports the floor when cheaper legs still cannot fit the budget", async () => {
    const { constraints } = await parseRequest({ text: AIRPORT_HERO, city: null });
    const { itinerary } = await buildPlan({ ...constraints, budgetInr: 1800 });
    expect(itinerary.withinBudget).toBe(false);
    expect(itinerary.warnings).toContainEqual(expect.stringMatching(/over your ₹1800 budget/));
  });

  it("normalises a zero budget and warns when the start landmark is missing", async () => {
    const { constraints } = await parseRequest({ text: "1 day in Bangalore", city: null });
    const { itinerary } = await buildPlan({ ...constraints, budgetInr: 0, originLandmarkId: "nowhere" });
    expect(itinerary.budgetInr).toBeNull();
    expect(itinerary.withinBudget).toBe(true);
    expect(itinerary.warnings).toContain("Couldn't find that start point; planned from your stay");
  });

  it("party size multiplies activities; legs connect consecutive landmarks", async () => {
    const { constraints } = await parseRequest({ text: "we are 3 friends, 1 day, history and food", city: null });
    const r = await buildPlan(constraints);
    const perHead = r.itinerary.items.reduce((s, i) => s + (i.estCostInr ?? 0), 0);
    expect(r.itinerary.totals.activitiesInr).toBe(perHead * 3);
    for (const l of r.itinerary.legs) expect(l.fromLandmarkId).not.toBe(l.toLandmarkId);
  });

  it("rejects an unsupported city before drafting an itinerary", async () => {
    const { constraints } = await parseRequest({ text: "Mumbai to Surat, 1 day trip", city: null });
    generateStructured.mockClear();
    await expect(buildPlan(constraints)).rejects.toThrow(/can't plan Mumbai → Surat yet/);
    expect(generateStructured).not.toHaveBeenCalled();
  });

  it("plans Delhi from Delhi's own seed", async () => {
    const { constraints } = await parseRequest({ text: "Delhi 1 day trip, history", city: null });
    const { itinerary } = await buildPlan(constraints);
    expect(itinerary.city).toBe("delhi");
    expect(itinerary.legs.length).toBeGreaterThan(0);
    for (const leg of itinerary.legs) expect(leg.fromLandmarkId).toMatch(/^del_/);
  });

  it.each([
    ["Whitefield to Bengaluru Airport at 8 am", "whitefield", "blr_airport", "08:00"],
    ["Indiranagar to Cubbon Park at 9 am", "indiranagar", "cubbon_park", "09:00"],
  ])("plans the requested direct leg for %s", async (text, fromLandmarkId, toLandmarkId, departAt) => {
    const { constraints } = await parseRequest({ text, city: null });
    const { itinerary } = PlanResponse.parse(await buildPlan(constraints));
    expect(itinerary.items.map((item) => item.placeLandmarkId)).toEqual([fromLandmarkId, toLandmarkId]);
    expect(itinerary.legs).toHaveLength(1);
    expect(itinerary.legs[0]).toMatchObject({ fromLandmarkId, toLandmarkId, departAt });
  });

  it("preserves the explicit start and the airport destination in a sightseeing itinerary", async () => {
    const { constraints } = await parseRequest({ text: "Whitefield to Bengaluru Airport, 2 days, food and history", city: null });
    const { itinerary } = await buildPlan(constraints);
    expect(itinerary.legs[0].fromLandmarkId).toBe("whitefield");
    expect(itinerary.legs.at(-1)?.toLandmarkId).toBe("blr_airport");
  });

  it("rebudget on the real plan: lowering never increases cost, < 50 ms", async () => {
    const { itinerary } = await priyaPlan();
    const t0 = performance.now();
    const r = rebudget({ itinerary, newBudgetInr: 1800, preference: "balanced" });
    expect(performance.now() - t0).toBeLessThan(50);
    expect(RebudgetResponse.safeParse(r).success).toBe(true);
    expect(r.itinerary.totals.totalInr).toBeLessThanOrEqual(itinerary.totals.totalInr);
    expect(r.savedInr).toBe(r.diff.reduce((s, d) => s - d.deltaInr, 0));
    expect(r.savedInr).toBe(itinerary.totals.totalInr - r.itinerary.totals.totalInr);
  });
});

describe("buildPlan (LLM draft)", () => {
  it("drops unknown IDs, overwrites costs from seed, adds stay bookends", async () => {
    const draft = {
      provider: "mock",
      data: {
        items: [
          { day: 1, order: 1, timeSlot: "morning_peak", title: "Lalbagh", placeLandmarkId: "lalbagh", kind: "visit", estCostInr: 9999, note: "Go early" },
          { day: 1, order: 2, timeSlot: "midday", title: "Fake place", placeLandmarkId: "atlantis", kind: "visit", estCostInr: 50, note: null },
          { day: 1, order: 3, timeSlot: "night", title: "VV Puram", placeLandmarkId: "vv_puram", kind: "food", estCostInr: 1, note: null },
          { day: 5, order: 1, timeSlot: "midday", title: "Out of range", placeLandmarkId: "cubbon_park", kind: "visit", estCostInr: 0, note: null },
        ],
      },
    };
    generateStructured.mockReset().mockImplementation(async (o: { feature: string }) => (o.feature === "plan" ? draft : null));
    const { constraints } = await parseRequest({ text: "1 day in bangalore, budget 2000", city: null });
    const r = await buildPlan(constraints);
    expect(r.source).toBe("live");
    const titles = r.itinerary.items.map((i) => i.placeLandmarkId);
    expect(titles).not.toContain("atlantis");
    expect(titles).not.toContain("cubbon_park");
    expect(r.itinerary.items[0].kind).toBe("stay");
    expect(r.itinerary.items.at(-1)!.kind).toBe("stay");
    const lalbagh = r.itinerary.items.find((i) => i.placeLandmarkId === "lalbagh")!;
    expect(lalbagh.estCostInr).toBe(30);
    expect(lalbagh.note).toBe("Go early");
  });

  it.each(["Costs 50 rupees", "Costs ₹ fifty", "Walk for ५ minutes", "This route is SaFe", "Safest pick", "Verified hours", "Guaranteed entry", "See live prices"])("drops unsupported notes: %s", async (note) => {
    generateStructured.mockReset().mockResolvedValue(null);
    const { constraints } = await parseRequest({ text: "1 day in Bangalore", city: null });
    const draft: LlmItineraryDraft = { items: [{ day: 1, order: 1, timeSlot: "morning_peak", title: "Lalbagh", placeLandmarkId: "lalbagh", kind: "visit", estCostInr: 0, note }] };
    const days = finalizeDraft(draft, constraints, seedFor(constraints.city));
    expect(days?.[0][0].note).toBeNull();
  });

  it("accepts an empty day 1 only when a late start leaves no slot open", async () => {
    const { constraints } = await parseRequest({ text: "2 days in Bangalore", city: null });
    const draft: LlmItineraryDraft = { items: [{ day: 2, order: 1, timeSlot: "morning_peak", title: "Lalbagh", placeLandmarkId: "lalbagh", kind: "visit", estCostInr: 0, note: null }] };
    expect(finalizeDraft(draft, constraints, seedFor("bengaluru"))).toBeNull();
    expect(finalizeDraft(draft, { ...constraints, departAt: "23:30" }, seedFor("bengaluru"))?.map((d) => d.length)).toEqual([0, 1]);
    expect(finalizeDraft(draft, { ...constraints, departAt: "17:00" }, seedFor("bengaluru"))).toBeNull();
  });

  it("never returns to the same landmark on another day (neighbouring places share one)", async () => {
    const { constraints } = await parseRequest({ text: "2 days in Bangalore", city: null });
    const draft: LlmItineraryDraft = { items: [
      { day: 1, order: 1, timeSlot: "midday", title: "Venkatappa Art Gallery", placeLandmarkId: "visvesvaraya_museum", kind: "visit", estCostInr: 0, note: null },
      { day: 1, order: 2, timeSlot: "evening_peak", title: "Lalbagh", placeLandmarkId: "lalbagh", kind: "visit", estCostInr: 0, note: null },
      { day: 2, order: 1, timeSlot: "morning_peak", title: "Visvesvaraya Industrial & Technological Museum", placeLandmarkId: "visvesvaraya_museum", kind: "visit", estCostInr: 85, note: null },
      { day: 2, order: 2, timeSlot: "midday", title: "Cubbon Park", placeLandmarkId: "cubbon_park", kind: "visit", estCostInr: 0, note: null },
    ] };
    const days = finalizeDraft(draft, constraints, seedFor("bengaluru"));
    expect(days?.[1].map((i) => i.placeLandmarkId)).not.toContain("visvesvaraya_museum");
  });

  it("falls back to the template when a day is empty after validation", async () => {
    generateStructured.mockReset().mockImplementation(async (o: { feature: string }) => (o.feature === "plan" ? { provider: "mock", data: { items: [] } } : null));
    const { constraints } = await parseRequest({ text: "2 days in bangalore", city: null });
    expect((await buildPlan(constraints)).source).toBe("fallback");
  });
});

describe("buildPlan (arrival leg)", () => {
  it("airport → Indiranagar at 22:00: arrival leg departs at the stated time", async () => {
    generateStructured.mockReset().mockResolvedValue(null);
    const { constraints } = await parseRequest({ text: "Airport to Indiranagar hostel at 10 pm, cheapest safe option", city: null });
    const r = await buildPlan(constraints);
    expect(r.itinerary.legs[0]).toMatchObject({ fromLandmarkId: "blr_airport", toLandmarkId: "indiranagar", departAt: "22:00" });
    expect(r.itinerary.legs[1].departAt).toBe("09:30");
  });
});
