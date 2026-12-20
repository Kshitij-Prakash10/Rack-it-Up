import { describe, expect, it } from "vitest";
import type { Itinerary } from "@/lib/schemas";
import { computeBreakdown } from "./FinancialBreakdown";

function sampleItinerary(overrides: Partial<Itinerary> = {}): Itinerary {
  return {
    city: "bengaluru",
    days: 2,
    budgetInr: 3000,
    items: [
      { id: "i1", day: 1, order: 1, timeSlot: "morning_peak", title: "Lalbagh", placeLandmarkId: "lalbagh", kind: "visit", estCostInr: 50, costEstimated: false, note: null },
      { id: "i2", day: 1, order: 2, timeSlot: "midday", title: "MTR", placeLandmarkId: "mtr", kind: "food", estCostInr: 250, costEstimated: true, note: null },
      { id: "i3", day: 1, order: 3, timeSlot: "night", title: "Indiranagar Hostel", placeLandmarkId: "indiranagar", kind: "stay", estCostInr: 700, costEstimated: true, note: null },
    ],
    legs: [
      { id: "l1", day: 1, fromLandmarkId: "lalbagh", toLandmarkId: "mtr", departAt: "12:00", chosenMode: "metro", chosenOptionId: "metro", chosenLabel: "Metro + walk", costInr: 40, minutes: 20, co2g: 80 },
    ],
    totals: {
      activitiesInr: 1000,
      transportInr: 40,
      totalInr: 1040,
      co2g: 80,
      co2AllCabG: 400,
    },
    withinBudget: true,
    warnings: [],
    ...overrides,
  };
}

describe("computeBreakdown", () => {
  it("splits transport, stay, food, and activities and sums to exact totalInr", () => {
    const itn = sampleItinerary();
    const segs = computeBreakdown(itn, 1);
    expect(segs.map((s) => [s.key, s.amountInr])).toEqual([
      ["transport", 40],
      ["stay", 700],
      ["food", 250],
      ["activities", 50],
    ]);
    const sum = segs.reduce((acc, s) => acc + s.amountInr, 0);
    expect(sum).toBe(itn.totals.totalInr);
  });

  it("scales stay and food by partySize and agrees with totals.activitiesInr", () => {
    const itn = sampleItinerary({
      totals: { activitiesInr: 2000, transportInr: 80, totalInr: 2080, co2g: 80, co2AllCabG: 400 },
    });
    const segs = computeBreakdown(itn, 2);
    expect(segs.map((s) => [s.key, s.amountInr])).toEqual([
      ["transport", 80],
      ["stay", 1400],
      ["food", 500],
      ["activities", 100],
    ]);
    expect(segs.reduce((acc, s) => acc + s.amountInr, 0)).toBe(2080);
  });

  it("returns empty array when totalInr is 0", () => {
    const itn = sampleItinerary({
      items: [],
      legs: [],
      totals: { activitiesInr: 0, transportInr: 0, totalInr: 0, co2g: 0, co2AllCabG: 0 },
    });
    expect(computeBreakdown(itn, 1)).toEqual([]);
  });

  it("omits zero categories and falls back cleanly if item costs do not reconcile", () => {
    const itn = sampleItinerary({
      items: [
        { id: "i1", day: 1, order: 1, timeSlot: "morning_peak", title: "Cubbon Park", placeLandmarkId: null, kind: "visit", estCostInr: 0, costEstimated: false, note: null },
      ],
      totals: { activitiesInr: 300, transportInr: 100, totalInr: 400, co2g: 80, co2AllCabG: 400 },
    });
    const segs = computeBreakdown(itn, 1);
    expect(segs.map((s) => [s.key, s.amountInr])).toEqual([
      ["transport", 100],
      ["activities", 300],
    ]);
    expect(segs.reduce((acc, s) => acc + s.amountInr, 0)).toBe(400);
  });
});
