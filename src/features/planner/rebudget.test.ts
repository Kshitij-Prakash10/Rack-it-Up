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

function leg(id: string, day: number, departAt: string, a: LegAlternative, fromLandmarkId = "x", toLandmarkId = "y"): Leg {
  return { id, day, fromLandmarkId, toLandmarkId, departAt, chosenMode: a.mode, chosenOptionId: a.optionId, chosenLabel: a.label, costInr: a.costInr, minutes: a.minutes, co2g: a.co2g };
}

// Seeded Bengaluru stops: the palace tour takes 120 min and the food street 75 min, so every swap below has room.
function itinerary(): Itinerary {
  const items: Itinerary["items"] = [
    { id: "i1", day: 1, order: 0, timeSlot: "morning_peak", title: "Backpacker hostel dorm bed, Indiranagar", placeLandmarkId: "indiranagar", kind: "stay", estCostInr: 700, costEstimated: true, note: null },
    { id: "i2", day: 1, order: 1, timeSlot: "morning_peak", title: "Bangalore Palace tour", placeLandmarkId: "bangalore_palace", kind: "visit", estCostInr: 280, costEstimated: true, note: null },
    { id: "i3", day: 1, order: 2, timeSlot: "midday", title: "VV Puram Food Street (Thindi Beedi) crawl", placeLandmarkId: "vv_puram", kind: "food", estCostInr: 0, costEstimated: true, note: null },
    { id: "i4", day: 1, order: 3, timeSlot: "night", title: "Back to Backpacker hostel dorm bed, Indiranagar", placeLandmarkId: "indiranagar", kind: "stay", estCostInr: 0, costEstimated: false, note: null },
  ];
  const legs = [
    leg("a", 1, "09:30", MENUS.a[0], "indiranagar", "bangalore_palace"),
    leg("b", 1, "13:00", MENUS.b[0], "bangalore_palace", "vv_puram"),
    leg("c", 1, "22:00", MENUS.c[0], "vv_puram", "indiranagar"),
  ];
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
    expect(r.itinerary.warnings.join(" ")).toMatch(/Skipping Bangalore Palace tour/);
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

// ---------------------------------------------------------------- fixed-schedule swaps

const PALACE = "Bangalore Palace tour"; // seeded 120 min
const FOOD = "VV Puram Food Street (Thindi Beedi) crawl"; // seeded 75 min
const SEEDED_MINUTES: Record<string, number> = { [PALACE]: 120, [FOOD]: 75 };

type Stop = [landmark: string, kind: Itinerary["items"][number]["kind"], title: string, costInr?: number];

/** Items per day in order; legs connect consecutive stops at the given departures with the given first options. */
function trip(days: Stop[][], rides: [day: number, departAt: string, first: LegAlternative][]): Itinerary {
  const items = days.flatMap((stops, d) => stops.map(([placeLandmarkId, kind, title, estCostInr = 0], order) => ({
    id: `d${d + 1}-${order}`, day: d + 1, order, timeSlot: "midday" as const, title, placeLandmarkId, kind, estCostInr, costEstimated: true, note: null,
  })));
  const pointer = new Map<number, number>();
  const legs = rides.map(([day, departAt, first], i) => {
    const stops = days[day - 1];
    const at = pointer.get(day) ?? 1;
    pointer.set(day, at + 1);
    return leg(`l${i}`, day, departAt, first, stops[at - 1][0], stops[at][0]);
  });
  return { city: "bengaluru", days: days.length, budgetInr: 5000, items, legs, totals: computeTotals(items, legs, 1, 2000), withinBudget: true, warnings: [] };
}

/** Independent check: each ride + seeded time at its stop makes the next published departure. */
function assertTimeline(it: Itinerary) {
  const abs = it.legs.map((l) => (l.day - 1) * 1440 + Number(l.departAt.slice(0, 2)) * 60 + Number(l.departAt.slice(3)));
  it.legs.forEach((l, i) => {
    if (i + 1 >= it.legs.length) return;
    const stop = it.items.find((item) => item.day === l.day && item.placeLandmarkId === l.toLandmarkId && item.order > 0)!;
    expect(abs[i] + l.minutes + (SEEDED_MINUTES[stop.title] ?? 0)).toBeLessThanOrEqual(abs[i + 1]);
  });
}

function reconcile(before: Itinerary, r: ReturnType<typeof rebudgetWith>) {
  expect(RebudgetResponse.safeParse(r).success).toBe(true);
  expect(r.savedInr).toBe(r.diff.reduce((s, d) => s - d.deltaInr, 0));
  expect(r.savedInr).toBe(before.totals.totalInr - r.itinerary.totals.totalInr);
  expect(r.itinerary.totals.transportInr).toBe(r.itinerary.legs.reduce((s, l) => s + l.costInr, 0));
  expect(r.itinerary.totals.co2g).toBe(r.itinerary.legs.reduce((s, l) => s + l.co2g, 0));
  expect(r.itinerary.totals.co2AllCabG).toBe(before.totals.co2AllCabG);
  expect(r.itinerary.totals.activitiesInr).toBe(before.totals.activitiesInr);
  for (const d of r.diff) {
    const was = before.legs.find((l) => l.id === d.legId)!;
    const now = r.itinerary.legs.find((l) => l.id === d.legId)!;
    expect(d.deltaInr).toBe(now.costInr - was.costInr);
    expect(d.deltaMinutes).toBe(now.minutes - was.minutes);
  }
  expect(r.itinerary.legs.map((l) => [l.id, l.day, l.departAt])).toEqual(before.legs.map((l) => [l.id, l.day, l.departAt]));
  expect(r.itinerary.items).toEqual(before.items);
  if (r.feasible) assertTimeline(r.itinerary);
}

const CAB = alt("cab", "cab", 400, 30);
const BUS_40_LATER = alt("bus", "bus", 30, 70, { hasBus: true });
const METRO_10_LATER = alt("metro", "metro", 60, 40, { maxWalkM: 300 });
const HOME: Stop = ["indiranagar", "stay", "Backpacker hostel dorm bed, Indiranagar", 100];

describe("rebudget keeps published departures possible", () => {
  // 09:30 + 30 min cab + 120 min palace = 12:00; the next ride leaves 12:10, so the morning leg has 10 min of slack.
  const tight = () => trip(
    [[HOME, ["bangalore_palace", "visit", PALACE, 200], ["vv_puram", "food", FOOD]]],
    [[1, "09:30", CAB], [1, "12:10", alt("auto", "auto", 100, 25)]],
  );

  it("refuses a 40-minute slower ride with 10 minutes of slack", () => {
    const before = tight();
    const snapshot = structuredClone(before);
    const r = rebudgetWith({ itinerary: before, newBudgetInr: 200, preference: "balanced" }, (l) => (l.id === "l0" ? [CAB, BUS_40_LATER] : []));
    expect(r.itinerary.legs[0].chosenOptionId).toBe("cab");
    expect(r.diff).toEqual([]);
    expect(r.feasible).toBe(false);
    expect(r.itinerary.warnings.join(" ")).toMatch(/keep your timings the trip is ~₹800, over your ₹200 budget/);
    expect(before).toEqual(snapshot);
    reconcile(before, r);
  });

  it("still takes a slower ride on the same leg that fits the slack", () => {
    const before = tight();
    const menu = (l: Leg) => (l.id === "l0" ? [CAB, BUS_40_LATER, METRO_10_LATER] : [alt("auto", "auto", 100, 25)]);
    const r = rebudgetWith({ itinerary: before, newBudgetInr: 500, preference: "balanced" }, menu);
    expect(r.itinerary.legs[0]).toMatchObject({ chosenOptionId: "metro", minutes: 40, departAt: "09:30" });
    expect(r.diff).toMatchObject([{ legId: "l0", deltaInr: -340, deltaMinutes: 10 }]);
    expect(r.feasible).toBe(true);
    reconcile(before, r);
  });

  it("never reports a budget as feasible when only an impossible ride would reach it", () => {
    const before = tight();
    const r = rebudgetWith({ itinerary: before, newBudgetInr: 440, preference: "balanced" }, (l) => (l.id === "l0" ? [CAB, BUS_40_LATER, METRO_10_LATER] : []));
    expect(r.itinerary.legs[0].chosenOptionId).toBe("metro"); // the bus would make ₹430 but misses the 12:10 ride
    expect(r.itinerary.totals.totalInr).toBe(300 + 60 + 100);
    expect(r.feasible).toBe(false);
    expect(r.itinerary.withinBudget).toBe(false);
    reconcile(before, r);
  });

  it("keeps the last ride of the day before midnight", () => {
    // 23:30 return: 20 min cab arrives 23:50; 35 min auto would arrive 00:05 on day 2; 29 min arrives 23:59.
    const cab = alt("cab", "cab", 300, 20);
    const make = () => trip([[["vv_puram", "food", FOOD], HOME]], [[1, "23:30", cab]]);
    const late = alt("auto", "auto", 150, 35);
    const blocked = rebudgetWith({ itinerary: make(), newBudgetInr: 100, preference: "balanced" }, () => [cab, late]);
    expect(blocked.itinerary.legs[0].chosenOptionId).toBe("cab");
    expect(blocked.feasible).toBe(false);
    reconcile(make(), blocked);

    const justInTime = alt("share", "auto", 200, 29);
    const r = rebudgetWith({ itinerary: make(), newBudgetInr: 350, preference: "balanced" }, () => [cab, late, justInTime]);
    expect(r.itinerary.legs[0]).toMatchObject({ chosenOptionId: "share", minutes: 29 });
    expect(r.feasible).toBe(true);
    reconcile(make(), r);
  });

  it("keeps an after-midnight return on day 2 and before day 2's first ride", () => {
    // 23:30 + 40 min arrives 00:10 on day 2; day 2 leaves the stay at 09:30.
    const cab = alt("cab", "cab", 300, 40);
    const make = () => trip(
      [[["vv_puram", "food", FOOD], HOME], [HOME, ["bangalore_palace", "visit", PALACE]]],
      [[1, "23:30", cab], [2, "09:30", alt("auto", "auto", 100, 25)]],
    );
    const slow = alt("auto", "auto", 120, 70); // arrives 00:40 day 2, long before 09:30
    const lower = rebudgetWith({ itinerary: make(), newBudgetInr: 350, preference: "balanced" }, (l) => (l.day === 1 ? [cab, slow] : []));
    expect(lower.itinerary.legs[0].chosenOptionId).toBe("auto");
    reconcile(make(), lower);

    // A faster ride would arrive 23:55 on day 1 and contradict the published "after midnight" arrival.
    const upgrade = rebudgetWith({ itinerary: make(), newBudgetInr: 9000, preference: "fastest" }, (l) => (l.day === 1 ? [cab, alt("xl", "cab", 500, 25)] : []));
    expect(upgrade.diff).toEqual([]);
  });

  it("checks identical endpoints on different days against their own day", () => {
    // Same palace → food street ride on both days; day 1 has 10 min of slack, day 2 has hours.
    const day = (food: string): Stop[] => [HOME, ["bangalore_palace", "visit", PALACE], ["vv_puram", "food", FOOD], ["indiranagar", "stay", food]];
    const make = () => trip(
      [day("Back to hostel"), day("Back to hostel")],
      [
        [1, "09:30", alt("auto", "auto", 100, 20)], [1, "12:00", CAB], [1, "13:55", alt("auto", "auto", 100, 20)],
        [2, "09:30", alt("auto", "auto", 100, 20)], [2, "12:00", CAB], [2, "20:00", alt("auto", "auto", 100, 20)],
      ],
    );
    // 12:00 + 30 + 75 = 13:45; day 1 leaves at 13:55 (10 min slack), day 2 at 20:00.
    const menu = (l: Leg) => (l.fromLandmarkId === "bangalore_palace" ? [CAB, BUS_40_LATER] : []);
    const before = make();
    const r = rebudgetWith({ itinerary: before, newBudgetInr: 100, preference: "balanced" }, menu);
    expect(r.itinerary.legs.map((l) => l.chosenOptionId)).toEqual(["auto", "cab", "auto", "auto", "bus", "auto"]);
    expect(r.diff.map((d) => [d.legId, d.day])).toEqual([["l4", 2]]);
    reconcile(before, r);
  });

  it("rejects a slower swap after an unidentifiable stop but keeps other savings", () => {
    const before = trip(
      [[HOME, ["bangalore_palace", "visit", "A palace tour not in the seed", 200], ["vv_puram", "food", FOOD]]],
      [[1, "09:30", CAB], [1, "16:00", CAB]],
    );
    const sameSpeed = alt("auto", "auto", 250, 30);
    const r = rebudgetWith({ itinerary: before, newBudgetInr: 100, preference: "balanced" }, () => [CAB, BUS_40_LATER, sameSpeed]);
    // Leg 0 can't prove the 40-minute delay is safe, so it only takes the equally fast auto; leg 1 ends the trip.
    expect(r.itinerary.legs.map((l) => l.chosenOptionId)).toEqual(["auto", "bus"]);
    expect(r.feasible).toBe(false);
    reconcile(before, r);
  });

  it("upgrades within budget without moving departures", () => {
    const before = tight();
    before.legs[0] = leg("l0", 1, "09:30", METRO_10_LATER, "indiranagar", "bangalore_palace");
    before.totals = computeTotals(before.items, before.legs, 1, 2000);
    const r = rebudgetWith({ itinerary: before, newBudgetInr: 6000, preference: "balanced" }, (l) => (l.id === "l0" ? [CAB, METRO_10_LATER] : []));
    expect(r.diff).toMatchObject([{ legId: "l0", deltaInr: 340, deltaMinutes: -10 }]);
    expect(r.diff[0].reason).toMatch(/Upgraded .* 10 min faster for ₹340 more/);
    expect(r.feasible).toBe(true);
    reconcile(before, r);
  });
});
