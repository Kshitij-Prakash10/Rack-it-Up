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
  return budgetInr === null || totalInr <= 1.1 * budgetInr;
}

/** Itinerary has no partySize field; recover it from activitiesInr / Σ item costs (≥ 1). */
export function inferPartySize(it: Itinerary): number {
  const perHead = it.items.reduce((s, i) => s + (i.estCostInr ?? 0), 0);
  if (perHead <= 0) return 1;
  return Math.min(6, Math.max(1, Math.round(it.totals.activitiesInr / perHead)));
}

/** "HH:MM" + minutes (wraps at 24h). */
export function addMinutes(hhmm: string, mins: number): string {
  const total = (((Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5)) + mins) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function isNight(hhmm: string): boolean {
  const h = Number(hhmm.slice(0, 2));
  return h >= 21 || h < 5;
}
