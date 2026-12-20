import type { Constraints, Itinerary, ItineraryItem } from "@/lib/schemas";
import { buildLegs } from "./plan";
import { rebudget } from "./rebudget";
import { computeTotals, isWithinBudget } from "./totals";

/** Notes buildLegs adds itself; dropped before a rebuild so they aren't repeated. */
const ARRIVAL_NOTE = /^Estimated arrival \d{2}:\d{2} on [^.]+\.\s*/;
const PRICE_NOTE = "Prices are estimates (~₹ est.) from published tariffs and typical costs.";

export class StopEditError extends Error {}

/**
 * Remove one sightseeing or food stop, then re-route and re-price the trip in
 * code: the rides around the gap are rebuilt by the same leg builder the
 * planner uses, and every total comes from computeTotals. No model is called.
 */
export async function removeStop(it: Itinerary, c: Constraints, itemId: string): Promise<{ itinerary: Itinerary; removed: ItineraryItem }> {
  const removed = it.items.find((i) => i.id === itemId);
  if (!removed) throw new StopEditError("That stop is not in this plan.");
  if (removed.kind !== "visit" && removed.kind !== "food") throw new StopEditError("Only sightseeing and food stops can be removed.");

  const draft = it.items
    .filter((i) => i.id !== itemId)
    .map((i) => ({ ...i, note: i.note ? i.note.replace(ARRIVAL_NOTE, "") || null : null }));
  // Keep each day's order, numbered from 0 again.
  const byDay = new Map<number, ItineraryItem[]>();
  for (const item of [...draft].sort((a, b) => a.day - b.day || a.order - b.order)) {
    byDay.set(item.day, [...(byDay.get(item.day) ?? []), item]);
  }
  const renumbered = [...byDay.values()].flatMap((items) => items.map((item, order) => ({ ...item, order, id: `d${item.day}-${order}` })));

  const constraints: Constraints = { ...c, city: it.city, days: it.days };
  const rebuiltLegs = await buildLegs(constraints, it.city, renumbered);
  const { items, co2AllCabG, warnings } = rebuiltLegs;
  // A ride the edit didn't touch (same day, places and departure) keeps the option the traveller had,
  // including any cheaper pick the budget slider made. Only the rides around the gap are new.
  const kept = new Map(it.legs.map((l) => [`${l.day}|${l.fromLandmarkId}|${l.toLandmarkId}|${l.departAt}`, l]));
  const legs = rebuiltLegs.legs.map((l) => {
    const same = kept.get(`${l.day}|${l.fromLandmarkId}|${l.toLandmarkId}|${l.departAt}`);
    return same ? { ...same, id: l.id } : l;
  });
  const totals = computeTotals(items, legs, constraints.partySize, co2AllCabG);
  const notes = [...warnings, ...(items.some((i) => i.costEstimated) || legs.length > 0 ? [PRICE_NOTE] : [])];
  const rebuilt: Itinerary = { ...it, items, legs, totals, withinBudget: isWithinBudget(totals.totalInr, it.budgetInr), warnings: notes };
  if (it.budgetInr === null || rebuilt.withinBudget) return { itinerary: rebuilt, removed };
  // Still over budget after the edit: let the deterministic re-optimiser pick cheaper rides.
  const adjusted = rebudget({ itinerary: { ...rebuilt, budgetInr: null }, newBudgetInr: it.budgetInr, preference: c.preference }, constraints.partySize);
  return { itinerary: adjusted.itinerary, removed };
}
