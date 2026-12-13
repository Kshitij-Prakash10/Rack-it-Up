import type { Itinerary, ItineraryItem, Leg } from "@/lib/schemas";

/** Pure: every number in an itinerary's totals comes from here. */
export function computeTotals(
  items: ItineraryItem[],
  legs: Leg[],
  partySize: number,
  co2AllCabG: number,
): Itinerary["totals"] {
  const activitiesInr = Math.round(items.reduce((s, i) => s + (i.estCostInr ?? 0), 0) * Math.max(1, partySize));
  const transportInr = Math.round(legs.reduce((s, l) => s + l.costInr, 0));
  const co2g = Math.round(legs.reduce((s, l) => s + l.co2g, 0));
  return { activitiesInr, transportInr, totalInr: activitiesInr + transportInr, co2g, co2AllCabG: Math.round(co2AllCabG) };
}

export function isWithinBudget(totalInr: number, budgetInr: number | null): boolean {
  return budgetInr === null || totalInr <= budgetInr;
}

/** Recover party size from activitiesInr / Σ item costs. Null means we cannot reprice the legs. */
export function inferPartySize(it: Itinerary): number | null {
  const perHead = it.items.reduce((s, i) => s + (i.estCostInr ?? 0), 0);
  if (perHead <= 0) return it.legs.length === 0 ? 1 : null;
  return Math.min(6, Math.max(1, Math.round(it.totals.activitiesInr / perHead)));
}

/** "HH:MM" + minutes (wraps at 24h). */
export function addMinutes(hhmm: string, mins: number): string {
  const total = (((Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5)) + mins) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
