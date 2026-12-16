import type { Itinerary } from "@/lib/schemas";

/** Small, hand-written 2-day Bengaluru plan for receipt tests (fictional; not a shared fixture). */
export const RECEIPT_FIXTURE: Itinerary = {
  city: "bengaluru",
  days: 2,
  budgetInr: 3000,
  items: [
    { id: "i1", day: 1, order: 1, timeSlot: "morning_peak", title: "Cubbon Park", placeLandmarkId: "cubbon_park", kind: "visit", estCostInr: 0, costEstimated: false, note: null },
    { id: "i2", day: 1, order: 2, timeSlot: "midday", title: "Lunch on Church Street", placeLandmarkId: "church_street", kind: "food", estCostInr: 350, costEstimated: true, note: "Try a darshini" },
    { id: "i3", day: 2, order: 1, timeSlot: "morning_peak", title: "Bangalore Palace", placeLandmarkId: "bangalore_palace", kind: "visit", estCostInr: 280, costEstimated: false, note: null },
  ],
  legs: [
    { id: "l1", day: 1, fromLandmarkId: "indiranagar", toLandmarkId: "cubbon_park", departAt: "08:40", chosenMode: "metro", chosenOptionId: "metro", chosenLabel: "Metro + walk", costInr: 40, minutes: 25, co2g: 120 },
    { id: "l2", day: 1, fromLandmarkId: "cubbon_park", toLandmarkId: "church_street", departAt: "12:30", chosenMode: "walk", chosenOptionId: "walk", chosenLabel: "Walk", costInr: 0, minutes: 14, co2g: 0 },
    { id: "l3", day: 2, fromLandmarkId: "indiranagar", toLandmarkId: "bangalore_palace", departAt: "09:10", chosenMode: "auto", chosenOptionId: "auto", chosenLabel: "Auto", costInr: 187, minutes: 32, co2g: 1460 },
  ],
  // Deliberately not equal to a naive sum of the rows above, so tests prove the receipt reads totals, never re-adds them.
  totals: { activitiesInr: 1890, transportInr: 227, totalInr: 2117, co2g: 1570, co2AllCabG: 4980 },
  withinBudget: true,
  warnings: [],
};

export const FIXTURE_NAMES: Record<string, string> = {
  indiranagar: "Indiranagar",
  cubbon_park: "Cubbon Park",
  church_street: "Church Street",
  bangalore_palace: "Bangalore Palace",
};
