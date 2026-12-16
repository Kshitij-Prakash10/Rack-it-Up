import { haversineKm } from "@/lib/geo/haversine";
import type { Constraints, ItineraryItem, TimeSlot } from "@/lib/schemas";
import { dayOneStart, DAY_MINUTES, placeVisit, permittedSlots, previousEvening, slotStart, TRANSIT_KINDS } from "./daySchedule";
import { slotForTime } from "./fallback";

/**
 * Deterministic template planner (no LLM, no I/O). Seed data is passed in so
 * this stays pure and testable. Interest- and budget-aware, prefers places
 * close to the previous stop to keep transport cheap.
 */

export interface PlannerPlace {
  id: string;
  landmarkId: string;
  name: string;
  kind: "visit" | "food" | "stay";
  interests: string[];
  costInr: number;
  costEstimated: boolean;
  durationMin: number;
  bestSlots: TimeSlot[];
}

export interface PlannerLandmark {
  id: string;
  name: string;
  kind: string;
  lat: number;
  lon: number;
}

export interface PlannerSeed {
  places: PlannerPlace[];
  landmark: (id: string) => PlannerLandmark | undefined;
}

export { previousEvening, SLOT_TIMES, TRANSIT_KINDS } from "./daySchedule";

export const DEFAULT_STAY_LANDMARK = "indiranagar";
/** rough per-leg transport allowance used only to size the activity budget */
const LEG_ALLOWANCE_INR = 120;

const INTEREST_SYNONYMS: Record<string, string[]> = {
  food: ["food", "cafes", "street_food"],
  cafes: ["cafes", "food"],
  history: ["history", "heritage", "culture"],
  heritage: ["heritage", "history"],
  culture: ["culture", "history", "art"],
  temples: ["spiritual", "temples"],
  temple: ["spiritual", "temples"],
  spiritual: ["spiritual", "temples"],
  nature: ["nature", "parks"],
  shopping: ["shopping", "markets"],
  nightlife: ["nightlife"],
};

function wantedTags(interests: string[]): Set<string> {
  const out = new Set<string>();
  for (const raw of interests) {
    const i = raw.toLowerCase().trim();
    for (const s of INTEREST_SYNONYMS[i] ?? [i]) out.add(s);
  }
  return out;
}

/** A destination with things to do but nowhere to sleep (a park, temple, market…) is a stop, not the stay. */
function isAttraction(seed: PlannerSeed, landmarkId: string): boolean {
  const here = seed.places.filter((p) => p.landmarkId === landmarkId);
  return here.some((p) => p.kind !== "stay") && !here.some((p) => p.kind === "stay");
}

/** Where the traveller sleeps / starts each day. */
export function chooseStayLandmark(c: Constraints, seed: PlannerSeed): string {
  const ok = (id: string | null) => (id && seed.landmark(id) ? id : null);
  const dest = ok(c.destinationLandmarkId);
  if (dest && !TRANSIT_KINDS.has(seed.landmark(dest)!.kind) && !isAttraction(seed, dest)) return dest;
  const origin = ok(c.originLandmarkId);
  if (origin && !TRANSIT_KINDS.has(seed.landmark(origin)!.kind)) return origin;
  return seed.landmark(DEFAULT_STAY_LANDMARK) ? DEFAULT_STAY_LANDMARK : (seed.places.find((p) => p.kind === "stay")?.landmarkId ?? DEFAULT_STAY_LANDMARK);
}

/** The destination's main activity when the destination is an attraction; it must appear on day 1. */
export function mustVisitPlace(c: Constraints, seed: PlannerSeed): PlannerPlace | null {
  const dest = c.destinationLandmarkId;
  if (!dest || !seed.landmark(dest) || !isAttraction(seed, dest)) return null;
  const tags = wantedTags(c.interests);
  const here = seed.places.filter((p) => p.landmarkId === dest && p.kind !== "stay");
  const score = (p: PlannerPlace) => (p.kind === "visit" ? 2 : 0) + p.interests.filter((t) => tags.has(t)).length;
  return [...here].sort((a, b) => score(b) - score(a) || a.costInr - b.costInr || a.id.localeCompare(b.id))[0] ?? null;
}

/** Activity slot that suits a place: its first best slot that we schedule, else the default for its kind. */
export function slotFor(place: PlannerPlace): TimeSlot {
  return permittedSlots(place)[0];
}

/** True when the trip starts at an airport/station/bus stand other than the stay (an arrival transfer). */
export function startsAtHub(c: Constraints, seed: PlannerSeed): boolean {
  const origin = c.originLandmarkId ? seed.landmark(c.originLandmarkId) : undefined;
  return Boolean(origin && origin.id !== chooseStayLandmark(c, seed) && TRANSIT_KINDS.has(origin.kind));
}

/** Earliest minute of day 1 for ordinary departures and activities (null = unbounded). */
export function dayOneBound(c: Constraints, seed: PlannerSeed): number | null {
  return dayOneStart(c.departAt, startsAtHub(c, seed));
}

export function findStayPlace(seed: PlannerSeed, landmarkId: string): PlannerPlace | null {
  return (
    seed.places
      .filter((p) => p.kind === "stay" && p.landmarkId === landmarkId)
      .sort((a, b) => a.costInr - b.costInr || a.id.localeCompare(b.id))[0] ?? null
  );
}

interface SlotPlan {
  slot: TimeSlot;
  kind: "visit" | "food";
}

const FULL_DAY: SlotPlan[] = [
  { slot: "morning_peak", kind: "visit" },
  { slot: "midday", kind: "food" },
  { slot: "evening_peak", kind: "visit" },
  { slot: "night", kind: "food" },
];
const NEIGHBOUR_SLOTS: Record<TimeSlot, TimeSlot[]> = {
  early_morning: ["morning_peak"],
  morning_peak: ["early_morning", "midday"],
  midday: ["morning_peak", "evening_peak"],
  evening_peak: ["midday", "night"],
  night: ["evening_peak", "late_night"],
  late_night: ["night"],
};
const TIGHT_DAY: SlotPlan[] = [FULL_DAY[0], FULL_DAY[1], FULL_DAY[3]];

export type ActivityDraft = Omit<ItineraryItem, "id" | "day" | "order">;

export function directRouteItems(from: PlannerLandmark, to: PlannerLandmark, slot: TimeSlot): ItineraryItem[] {
  const start = { id: "d1-0", day: 1, order: 0, timeSlot: slot, title: `Depart from ${from.name}`, placeLandmarkId: from.id, kind: "transit" as const, estCostInr: 0, costEstimated: false, note: null };
  return [start, { ...start, id: "d1-1", order: 1, title: `Arrive at ${to.name}`, placeLandmarkId: to.id }];
}

const STAY_WORDS = /\b(hostel|hotel|stay|lodge|guesthouse|guest house)\b/i;

/**
 * Nights to pay for: one between each pair of days, plus one when the traveller
 * reaches an airport/station the evening before. Arriving from outside, or
 * asking for a hostel or hotel, always means at least one. A day trip is free.
 */
export function stayNights(c: Constraints, seed: PlannerSeed): number {
  const days = Math.min(7, Math.max(1, c.days));
  const origin = c.originLandmarkId ? seed.landmark(c.originLandmarkId) : undefined;
  const arrives = Boolean(origin && origin.id !== chooseStayLandmark(c, seed) && TRANSIT_KINDS.has(origin.kind));
  const needsBed = arrives || STAY_WORDS.test(c.destinationText ?? "");
  return Math.max(days - 1 + (arrives && previousEvening(c.departAt) ? 1 : 0), needsBed ? 1 : 0);
}

/**
 * Wraps each day's activities with the code-owned stay bookends (check-in /
 * start, back to stay) and an arrival item on day 1 when the trip starts at
 * an airport/station. Assigns final ids and orders.
 */
export function assembleDays(c: Constraints, seed: PlannerSeed, activitiesByDay: ActivityDraft[][]): ItineraryItem[] {
  const stayLm = chooseStayLandmark(c, seed);
  const stayLandmark = seed.landmark(stayLm);
  const stayPlace = findStayPlace(seed, stayLm);
  const stayName = stayPlace?.name ?? stayLandmark?.name ?? stayLm;
  const origin = c.originLandmarkId ? seed.landmark(c.originLandmarkId) : undefined;
  const startsElsewhere = origin && origin.id !== stayLm;
  const arrivesAtHub = startsElsewhere && TRANSIT_KINDS.has(origin.kind);
  const destination = c.destinationLandmarkId ? seed.landmark(c.destinationLandmarkId) : undefined;
  const nights = stayNights(c, seed);
  const baseName = stayLandmark?.name ?? stayLm;
  const items: ItineraryItem[] = [];

  activitiesByDay.forEach((activities, idx) => {
    const day = idx + 1;
    let order = 0;
    const push = (it: ActivityDraft) => {
      items.push({ id: `d${day}-${order}`, day, order, ...it });
      order++;
    };
    if (day === 1 && startsElsewhere) {
      const lateArrival = arrivesAtHub && previousEvening(c.departAt);
      push({
        timeSlot: c.departAt ? slotForTime(c.departAt) : "morning_peak",
        title: arrivesAtHub ? `Arrive at ${origin.name}` : `Start from ${origin.name}`,
        placeLandmarkId: origin.id,
        kind: "transit",
        estCostInr: 0,
        costEstimated: false,
        note: lateArrival ? `Arrives ${c.departAt}, the evening before day 1's sightseeing` : null,
      });
    }
    const startSlot = activities[0]?.timeSlot === "early_morning" ? "early_morning" : "morning_peak";
    const baseSlot = day === 1 && c.departAt ? slotForTime(c.departAt) : startSlot;
    const placeLandmarkId = stayLandmark ? stayLm : null;
    // On a day trip the base area is only where the day starts and ends.
    const pays = day <= nights;
    push({
      timeSlot: baseSlot,
      title: nights === 0 ? `Start from ${baseName}` : day === 1 ? `Check in: ${stayName}` : `Start from ${stayName}`,
      placeLandmarkId,
      kind: "stay",
      estCostInr: nights === 0 ? 0 : !stayPlace ? null : pays ? stayPlace.costInr : 0,
      costEstimated: nights === 0 ? false : stayPlace ? pays && stayPlace.costEstimated : true,
      note: nights === 0 ? null : !stayPlace ? "Stay cost not included" : pays ? `Night ${day}, per person (~₹ est.)` : null,
    });
    activities.forEach(push);
    if (day === activitiesByDay.length && destination && TRANSIT_KINDS.has(destination.kind)) {
      push({ timeSlot: "night", title: `Arrive at ${destination.name}`, placeLandmarkId: destination.id, kind: "transit", estCostInr: 0, costEstimated: false, note: null });
    } else if (activities.length > 0) {
      // A day with nothing planned (a late start) has no ride back to the place it already ends at.
      push({ timeSlot: "night", title: `Back to ${nights === 0 ? baseName : stayName}`, placeLandmarkId: stayLandmark ? stayLm : null, kind: "stay", estCostInr: 0, costEstimated: false, note: null });
    }
  });
  return items;
}

/** Per-person ₹ available for activities over the whole trip after stay and a ride allowance; null = no budget. */
export function activityCapPerPerson(c: Constraints, seed: PlannerSeed): number | null {
  if (c.budgetInr === null) return null;
  const days = Math.min(7, Math.max(1, c.days));
  const party = Math.max(1, c.partySize);
  const stayCost = findStayPlace(seed, chooseStayLandmark(c, seed))?.costInr ?? 0;
  const pool = c.budgetInr * 0.9 - stayCost * stayNights(c, seed) * party - LEG_ALLOWANCE_INR * 5 * days;
  return Math.max(0, pool / party);
}

/** Deterministic interest/budget-aware selection; returns the full item list. */
export function templateItems(c: Constraints, seed: PlannerSeed): ItineraryItem[] {
  const days = Math.min(7, Math.max(1, c.days));
  const stayLm = chooseStayLandmark(c, seed);
  const stayLandmark = seed.landmark(stayLm);
  const tags = wantedTags(c.interests);

  // activity budget per person per day (null = unconstrained)
  const tripCap = activityCapPerPerson(c, seed);
  const perDayCap = tripCap === null ? null : tripCap / days;
  const plan = perDayCap !== null && perDayCap < 350 ? TIGHT_DAY : FULL_DAY;

  const used = new Set<string>();
  const bound = dayOneBound(c, seed);
  const must = mustVisitPlace(c, seed);
  const placed = must ? placeVisit(must, days, bound) : null;
  if (must) used.add(must.id);
  const byDay: ActivityDraft[][] = [];
  for (let day = 1; day <= days; day++) {
    const acts: ActivityDraft[] = [];
    let prev = stayLandmark;
    let remaining = perDayCap;
    const dayTags = new Set<string>();
    const dayBound = day === 1 ? bound : null;
    const mustSlot = must && placed?.day === day ? placed.slot : null;
    const open = plan.filter((sp) => slotStart(sp.slot, dayBound) !== null);
    const dayPlan = must && mustSlot
      ? [...open.filter((sp) => sp.slot !== mustSlot), { slot: mustSlot, kind: must.kind as "visit" | "food" }]
          .sort((a, b) => FULL_DAY.findIndex((x) => x.slot === a.slot) - FULL_DAY.findIndex((x) => x.slot === b.slot))
      : open;
    for (const sp of dayPlan) {
      // Only visits that finish before midnight when started at this slot's time.
      const maxDuration = DAY_MINUTES - 1 - (slotStart(sp.slot, dayBound) ?? DAY_MINUTES);
      const pick = must && sp.slot === mustSlot
        ? must
        : pickPlace(seed, sp, { used, tags, dayTags, prev, remaining, stay: stayLandmark, maxDuration });
      if (!pick) continue;
      used.add(pick.id);
      pick.interests.forEach((t) => dayTags.add(t));
      if (remaining !== null) remaining -= pick.costInr;
      const lm = seed.landmark(pick.landmarkId);
      if (lm) prev = lm;
      acts.push({
        timeSlot: sp.slot,
        title: pick.name,
        placeLandmarkId: lm ? pick.landmarkId : null,
        kind: pick.kind,
        estCostInr: pick.costInr,
        costEstimated: pick.costEstimated,
        note: null,
      });
    }
    byDay.push(acts);
  }
  return assembleDays(c, seed, byDay);
}

function pickPlace(
  seed: PlannerSeed,
  sp: SlotPlan,
  ctx: { used: Set<string>; tags: Set<string>; dayTags: Set<string>; prev: PlannerLandmark | undefined; remaining: number | null; stay: PlannerLandmark | undefined; maxDuration: number },
): PlannerPlace | null {
  // Only places that suit this time of day (or the slot next to it): no breakfast at night, no sunset at 9 am.
  const fits = (p: PlannerPlace) => p.bestSlots.includes(sp.slot) || p.bestSlots.some((b) => NEIGHBOUR_SLOTS[sp.slot].includes(b));
  const pool = seed.places.filter((p) => p.kind !== "stay" && !ctx.used.has(p.id) && fits(p) && p.durationMin <= ctx.maxDuration);
  if (pool.length === 0) return null;
  const scored = pool.map((p) => {
    let s = 0;
    if (p.kind !== sp.kind) s -= 50;
    if (p.bestSlots.includes(sp.slot)) s += 12;
    else if (p.bestSlots.some((b) => NEIGHBOUR_SLOTS[sp.slot].includes(b))) s -= 10;
    else s -= 40;
    const matches = p.interests.filter((t) => ctx.tags.has(t)).length;
    s += Math.min(matches, 2) * 15;
    s -= p.interests.filter((t) => ctx.dayTags.has(t)).length * 4; // variety within a day
    const lm = seed.landmark(p.landmarkId);
    // Stay near the previous stop and near the stay, so a day doesn't cross the city.
    if (lm && ctx.prev) s -= Math.min(haversineKm(ctx.prev, lm), 25) * 1.5;
    if (lm && ctx.stay) s -= Math.min(haversineKm(ctx.stay, lm), 25) * 1.5;
    if (ctx.remaining !== null) {
      s -= Math.max(0, p.costInr - ctx.remaining) / 10 + p.costInr / 50;
    } else {
      s -= p.costInr / 200;
    }
    return { p, s };
  });
  scored.sort((a, b) => b.s - a.s || a.p.costInr - b.p.costInr || a.p.id.localeCompare(b.p.id));
  return scored[0].p;
}
