import { describe, expect, it } from "vitest";
import { RebudgetResponse, type Itinerary, type Leg } from "@/lib/schemas";
import { getTariffs } from "@/lib/seed/load";
import { rebudgetWith, type AlternativesFn, type LegAlternative } from "./rebudget";
import { computeTotals } from "./totals";

const alt = (id: string, mode: LegAlternative["mode"], costInr: number, minutes: number, extra: Partial<LegAlternative> = {}): LegAlternative => ({
  optionId: id, label: id, mode, costInr, minutes, co2g: costInr, maxWalkM: 0, hasBus: false, excluded: false, ...extra,
});

// per-leg option menus keyed by leg id
const MENUS: Record<string, LegAlternative[]> = {
  a: [alt("cab", "cab", 400, 30), alt("auto", "auto", 250, 35), alt("metro", "metro", 60, 40, { maxWalkM: 300 }), alt("bus", "bus", 30, 60, { hasBus: true })],
  b: [alt("cab", "cab", 300, 20), alt("auto", "auto", 180, 25), alt("bus", "bus", 25, 45, { hasBus: true }), alt("walk", "walk", 0, 70, { maxWalkM: 2500 })],
  // night leg: bus and long walk are off-limits
  c: [alt("cab", "cab", 700, 45), alt("auto", "auto", 450, 50), alt("bus", "bus", 40, 80, { hasBus: true }), alt("metro", "metro", 80, 60, { maxWalkM: 900 })],
};
const alternatives: AlternativesFn = (leg) => MENUS[leg.id];

function leg(id: string, day: number, departAt: string, a: LegAlternative): Leg {
  return { id, day, fromLandmarkId: "x", toLandmarkId: "y", departAt, chosenMode: a.mode, chosenOptionId: a.optionId, chosenLabel: a.label, costInr: a.costInr, minutes: a.minutes, co2g: a.co2g };
}

function itinerary(): Itinerary {
  const items: Itinerary["items"] = [
    { id: "i1", day: 1, order: 0, timeSlot: "morning_peak", title: "Hostel", placeLandmarkId: "indiranagar", kind: "stay", estCostInr: 700, costEstimated: true, note: null },
    { id: "i2", day: 1, order: 1, timeSlot: "midday", title: "Palace", placeLandmarkId: "bangalore_palace", kind: "visit", estCostInr: 280, costEstimated: true, note: null },
  ];
  const legs = [leg("a", 1, "09:30", MENUS.a[0]), leg("b", 1, "13:00", MENUS.b[0]), leg("c", 1, "22:00", MENUS.c[0])];
  const totals = computeTotals(items, legs, 2, 3000);
  return { city: "bengaluru", days: 1, budgetInr: 4000, items, legs, totals, withinBudget: true, warnings: [] };
}

describe("rebudget", () => {
  it("baseline totals: activities × party + transport", () => {
    expect(itinerary().totals).toMatchObject({ activitiesInr: 1960, transportInr: 1400, totalInr: 3360 });
  });

  it("lowering the budget never increases cost; diff sums to savedInr; respects night rule", () => {
    const before = itinerary();
    getTariffs(before.city); // Load and validate the city seed separately from the optimisation timing.
    const t0 = performance.now();
    const r = rebudgetWith({ itinerary: before, newBudgetInr: 2600, preference: "balanced" }, alternatives);
    const ms = performance.now() - t0;
    expect(RebudgetResponse.safeParse(r).success).toBe(true);
    expect(ms).toBeLessThan(50);
    expect(r.itinerary.totals.totalInr).toBeLessThanOrEqual(before.totals.totalInr);
    expect(r.savedInr).toBe(-r.diff.reduce((s, d) => s + d.deltaInr, 0));
    expect(r.savedInr).toBe(before.totals.totalInr - r.itinerary.totals.totalInr);
    expect(r.itinerary.totals.totalInr).toBeLessThanOrEqual(2600);
    expect(r.feasible).toBe(true);
    const night = r.itinerary.legs.find((l) => l.id === "c")!;
    expect(["bus", "metro"]).not.toContain(night.chosenOptionId);
    for (const d of r.diff) expect(d.reason).toMatch(/Swapped .* saves ₹\d+/);
    // totals still equal the sum of parts
    expect(r.itinerary.totals.transportInr).toBe(r.itinerary.legs.reduce((s, l) => s + l.costInr, 0));
  });

  it("infeasible budget → cheapest safe legs, feasible=false, warning", () => {
    const r = rebudgetWith({ itinerary: itinerary(), newBudgetInr: 500, preference: "balanced" }, alternatives);
    expect(r.feasible).toBe(false);
    expect(r.itinerary.withinBudget).toBe(false);
    expect(r.itinerary.legs.map((l) => l.chosenOptionId)).toEqual(["bus", "walk", "auto"]);
    expect(r.itinerary.warnings.join(" ")).toMatch(/Skipping Palace/);
  });

  it("rejects a budget below the total even inside the old tolerance", () => {
    const r = rebudgetWith({ itinerary: itinerary(), newBudgetInr: 3300, preference: "balanced" }, () => []);
    expect(r.itinerary.totals.totalInr).toBe(3360);
    expect(r.feasible).toBe(false);
    expect(r.itinerary.withinBudget).toBe(false);
  });

  it("never swaps to a repriced copy of the current option", () => {
    const current = itinerary();
    const r = rebudgetWith({ itinerary: current, newBudgetInr: 3300, preference: "balanced" }, (l) => [
      alt(l.chosenOptionId, l.chosenMode, l.costInr - 100, l.minutes),
    ]);
    expect(r.diff).toEqual([]);
    expect(r.savedInr).toBe(0);
    expect(r.itinerary.legs).toEqual(current.legs);
  });

  it("does not price alternatives when the party size cannot be inferred", () => {
    const current = itinerary();
    current.items = current.items.map((i) => ({ ...i, estCostInr: 0 }));
    current.totals = computeTotals(current.items, current.legs, 2, current.totals.co2AllCabG);
    const r = rebudgetWith({ itinerary: current, newBudgetInr: 1300, preference: "balanced" }, () => {
      throw new Error("Ambiguous itinerary should not be priced");
    });
    expect(r).toMatchObject({ diff: [], savedInr: 0, feasible: false, itinerary: { ...current, warnings: ["Can't re-plan this itinerary safely"] } });
  });

  it("raising the budget upgrades back towards faster legs within budget", () => {
    const low = rebudgetWith({ itinerary: itinerary(), newBudgetInr: 2600, preference: "balanced" }, alternatives).itinerary;
    const r = rebudgetWith({ itinerary: low, newBudgetInr: 5000, preference: "balanced" }, alternatives);
    expect(r.itinerary.totals.totalInr).toBeGreaterThanOrEqual(low.totals.totalInr);
    expect(r.itinerary.totals.totalInr).toBeLessThanOrEqual(5000);
    expect(r.diff.every((d) => d.deltaInr > 0 && d.deltaMinutes < 0)).toBe(true);
    expect(r.savedInr).toBe(-r.diff.reduce((s, d) => s + d.deltaInr, 0));
  });

  it("monotone: lower budgets never cost more", () => {
    let prev = Infinity;
    for (const b of [4000, 3200, 3000, 2800, 2600, 2400, 2000]) {
      const r = rebudgetWith({ itinerary: itinerary(), newBudgetInr: b, preference: "balanced" }, alternatives);
      expect(r.itinerary.totals.totalInr).toBeLessThanOrEqual(prev);
      prev = r.itinerary.totals.totalInr;
    }
  });
});
