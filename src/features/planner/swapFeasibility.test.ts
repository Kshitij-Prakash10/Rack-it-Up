import { describe, expect, it } from "vitest";
import type { Itinerary, ItineraryItem, Leg } from "@/lib/schemas";
import { absoluteDepartures, fitsSchedule, scheduleWindows, stopsAfterLegs, type DwellFn } from "./swapFeasibility";

const DWELL: Record<string, number> = { palace: 120, food: 75 };
const dwell: DwellFn = (item) => (item.kind === "stay" || item.kind === "transit" ? 0 : DWELL[item.title] ?? null);

function item(day: number, order: number, placeLandmarkId: string, kind: ItineraryItem["kind"], title: string = kind): ItineraryItem {
  return { id: `d${day}-${order}`, day, order, timeSlot: "midday", title, placeLandmarkId, kind, estCostInr: 0, costEstimated: true, note: null };
}

function leg(id: string, day: number, departAt: string, fromLandmarkId: string, toLandmarkId: string, minutes: number): Leg {
  return { id, day, fromLandmarkId, toLandmarkId, departAt, chosenMode: "cab", chosenOptionId: "cab", chosenLabel: "Cab", costInr: 100, minutes, co2g: 100 };
}

function trip(items: ItineraryItem[], legs: Leg[]): Itinerary {
  return {
    city: "bengaluru", days: Math.max(...items.map((i) => i.day)), budgetInr: null, items, legs, withinBudget: true, warnings: [],
    totals: { activitiesInr: 0, transportInr: 0, totalInr: 0, co2g: 0, co2AllCabG: 0 },
  };
}

describe("swapFeasibility", () => {
  it("places the evening-before transfer a day earlier and rejects out-of-order clocks", () => {
    const transfer = leg("t", 1, "22:00", "airport", "stay", 60);
    const next = leg("n", 1, "09:30", "stay", "palace", 20);
    expect(absoluteDepartures([transfer, next])).toEqual([-120, 570]);
    expect(absoluteDepartures([next, leg("x", 1, "11:00", "palace", "food", 20), leg("y", 1, "10:00", "food", "stay", 20)])).toBeNull();
    expect(absoluteDepartures([leg("d2", 2, "09:30", "a", "b", 10)])).toEqual([1440 + 570]);
  });

  it("matches stops by day, order and both endpoints", () => {
    const items = [
      item(1, 0, "stay", "stay"), item(1, 1, "palace", "visit", "palace"), item(1, 2, "stay", "stay"),
      item(2, 0, "stay", "stay"), item(2, 1, "palace", "visit", "unknown"), item(2, 2, "palace", "food", "food"), item(2, 3, "stay", "stay"),
    ];
    const legs = [leg("a", 1, "09:00", "stay", "palace", 20), leg("b", 1, "12:00", "palace", "stay", 20), leg("c", 2, "09:00", "stay", "palace", 20), leg("d", 2, "14:00", "palace", "stay", 20)];
    const stops = stopsAfterLegs(trip(items, legs), dwell);
    expect(stops.map((s) => s.item?.id)).toEqual(["d1-1", "d1-2", "d2-1", "d2-3"]);
    // day 2's palace is followed by a second stop at the same place, whose wait isn't recorded
    expect(stops.map((s) => s.dwell)).toEqual([120, 0, null, 0]);
  });

  it("computes windows from the next fixed departure, the activity midnight and the arrival day", () => {
    const items = [item(1, 0, "stay", "stay"), item(1, 1, "palace", "visit", "palace"), item(1, 2, "food", "food", "food"), item(1, 3, "stay", "stay")];
    const legs = [leg("a", 1, "09:30", "stay", "palace", 30), leg("b", 1, "12:10", "palace", "food", 20), leg("c", 1, "23:30", "food", "stay", 20)];
    const it0 = trip(items, legs);
    const windows = scheduleWindows(it0, dwell);
    expect(windows).toEqual([
      { minMinutes: expect.any(Number), maxMinutes: 40, verified: true }, // 09:30 + 40 + 120 = 12:10
      { minMinutes: expect.any(Number), maxMinutes: 605, verified: true }, // limited by the 23:30 departure: 12:10 + 605 + 75 = 23:30
      { minMinutes: expect.any(Number), maxMinutes: 29, verified: true }, // 23:59 is the last arrival on day 1
    ]);
    expect(fitsSchedule(windows, legs)).toBe(true);
    expect(fitsSchedule(windows, legs.map((l, i) => (i === 0 ? { ...l, minutes: 41 } : l)))).toBe(false);
    expect(fitsSchedule(windows, legs.map((l, i) => (i === 2 ? { ...l, minutes: 30 } : l)))).toBe(false);
  });

  it("keeps an activity ending before midnight even on the trip's last leg", () => {
    const items = [item(1, 0, "stay", "stay"), item(1, 1, "food", "food", "food")];
    const [window] = scheduleWindows(trip(items, [leg("a", 1, "22:00", "stay", "food", 20)]), dwell);
    expect(window.maxMinutes).toBe(1439 - 75 - 1320); // 22:00 + 44 + 75 = 23:59
  });

  it("does not let an unverifiable leg get slower but still lets it get faster", () => {
    const items = [item(1, 0, "stay", "stay"), item(1, 1, "palace", "visit", "not seeded"), item(1, 2, "stay", "stay")];
    const legs = [leg("a", 1, "09:30", "stay", "palace", 30), leg("b", 1, "18:00", "palace", "stay", 30)];
    const [first] = scheduleWindows(trip(items, legs), dwell);
    expect(first).toMatchObject({ maxMinutes: 30, verified: false });
    expect(first.minMinutes).toBeLessThan(30);
  });

  it("holds an after-midnight arrival on the next calendar day", () => {
    const items = [item(1, 0, "food", "food", "food"), item(1, 1, "stay", "stay"), item(2, 0, "stay", "stay"), item(2, 1, "palace", "visit", "palace")];
    const legs = [leg("a", 1, "23:30", "food", "stay", 40), leg("b", 2, "09:30", "stay", "palace", 20)];
    const [late] = scheduleWindows(trip(items, legs), dwell);
    expect(late).toEqual({ minMinutes: 30, maxMinutes: 600, verified: true }); // 00:00 ≤ arrival ≤ 09:30 on day 2
  });

  it("treats an unschedulable leg order as unverifiable", () => {
    const items = [item(1, 0, "a", "stay"), item(1, 1, "b", "stay"), item(1, 2, "c", "stay")];
    const windows = scheduleWindows(trip(items, [leg("x", 1, "12:00", "a", "b", 30), leg("y", 1, "10:00", "b", "c", 30)]), dwell);
    expect(windows.every((w) => !w.verified && w.minMinutes === 30 && w.maxMinutes === 30)).toBe(true);
  });
});
