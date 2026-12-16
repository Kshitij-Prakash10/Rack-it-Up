import type { TimeSlot } from "@/lib/schemas";
import { slotForTime } from "./fallback";
import type { ActivityDraft, PlannerPlace } from "./template";
import { addMinutes } from "./totals";

/**
 * Pure day-clock rules shared by the template, the AI-draft checks and the leg
 * scheduler (no I/O). Minutes are counted from day 1, 00:00 IST.
 */

export const DAY_MINUTES = 24 * 60;

/** Representative clock time for each slot (legs depart at the target item's slot time). */
export const SLOT_TIMES: Record<TimeSlot, string> = {
  early_morning: "06:30",
  morning_peak: "09:30",
  midday: "13:00",
  evening_peak: "17:30",
  night: "21:00",
  late_night: "23:00",
};

export const TRANSIT_KINDS = new Set(["airport", "station", "bus_stand"]);

/** Activity slots in day order. */
export const ACTIVITY_SLOTS: TimeSlot[] = ["early_morning", "morning_peak", "midday", "evening_peak", "night"];
/** Slots the planner fills with activities. */
export const SCHEDULED_SLOTS: TimeSlot[] = ["morning_peak", "midday", "evening_peak", "night"];

const SLOT_LABELS: Record<TimeSlot, string> = {
  early_morning: "early morning",
  morning_peak: "morning",
  midday: "midday",
  evening_peak: "evening",
  night: "night",
  late_night: "late night",
};

/** A hub arrival from 17:00 is the evening before day 1's sightseeing. */
export function previousEvening(departAt: string | null): boolean {
  return departAt !== null && departAt >= "17:00";
}

export function minutesOfDay(clock: string): number {
  const [hours, minutes] = clock.split(":").map(Number);
  return hours * 60 + minutes;
}

/**
 * Earliest minute on day 1 for ordinary departures and activities. A stated
 * time bounds the stay or ordinary start; a hub arrival the evening before
 * leaves day 1 unbounded (sightseeing starts the next morning).
 */
export function dayOneStart(departAt: string | null, startsAtHub: boolean): number | null {
  if (departAt === null || (startsAtHub && previousEvening(departAt))) return null;
  return minutesOfDay(departAt);
}

/** Minute an activity in `slot` would start on a day whose earliest start is `bound`, or null once that slot has passed. */
export function slotStart(slot: TimeSlot, bound: number | null): number | null {
  const start = Math.max(bound ?? 0, minutesOfDay(SLOT_TIMES[slot]));
  return start < DAY_MINUTES && slotForTime(addMinutes("00:00", start)) === slot ? start : null;
}

/** Scheduled activity slots that have not passed on a day whose earliest start is `bound`. */
export function openSlots(bound: number | null): TimeSlot[] {
  return SCHEDULED_SLOTS.filter((slot) => slotStart(slot, bound) !== null);
}

/** Slots where a place may be planned: its seeded best slots that we schedule, else the default for its kind. */
export function permittedSlots(place: Pick<PlannerPlace, "bestSlots" | "kind">): TimeSlot[] {
  const best = place.bestSlots.filter((slot) => SCHEDULED_SLOTS.includes(slot));
  return best.length ? best : [place.kind === "food" ? "midday" : "morning_peak"];
}

/** True when the place can start in `slot` and finish its seeded visit before midnight. */
export function fitsSlot(place: Pick<PlannerPlace, "durationMin">, slot: TimeSlot, bound: number | null): boolean {
  const start = slotStart(slot, bound);
  return start !== null && start + place.durationMin < DAY_MINUTES;
}

export interface Placement {
  day: number;
  slot: TimeSlot;
}

/** First day, then first permitted slot, where the place fits. Only day 1 carries the start bound. */
export function placeVisit(place: PlannerPlace, days: number, bound: number | null, fromDay = 1): Placement | null {
  for (let day = fromDay; day <= days; day++) {
    const slot = permittedSlots(place).find((s) => fitsSlot(place, s, day === 1 ? bound : null));
    if (slot) return { day, slot };
  }
  return null;
}

export function mustVisitDraft(place: PlannerPlace, slot: TimeSlot): ActivityDraft {
  return {
    timeSlot: slot,
    title: place.name,
    placeLandmarkId: place.landmarkId,
    kind: place.kind,
    estCostInr: place.costInr,
    costEstimated: place.costEstimated,
    note: null,
  };
}

/** Insert an activity in its slot, replacing whatever the day had planned there, and keep slot order. */
export function putInSlot<T extends ActivityDraft>(day: T[], item: T): T[] {
  return [...day.filter((i) => i.timeSlot !== item.timeSlot), item]
    .sort((a, b) => ACTIVITY_SLOTS.indexOf(a.timeSlot) - ACTIVITY_SLOTS.indexOf(b.timeSlot));
}

/**
 * Keep the must-visit place where it can actually happen: leave it if its slot
 * is still open, otherwise move it to the first permitted slot on that day or a
 * later one. Removes it when nothing fits (the caller explains the omission).
 */
export function placeMustVisit(byDay: ActivityDraft[][], must: PlannerPlace, bound: number | null): ActivityDraft[][] {
  const isMust = (i: ActivityDraft) => i.placeLandmarkId === must.landmarkId && i.title === must.name;
  const at = byDay.findIndex((d) => d.some(isMust));
  if (at >= 0) {
    const current = byDay[at].find(isMust)!;
    if (permittedSlots(must).includes(current.timeSlot) && fitsSlot(must, current.timeSlot, at === 0 ? bound : null)) return byDay;
  }
  const without = byDay.map((d) => d.filter((i) => !isMust(i)));
  const placement = placeVisit(must, byDay.length, bound);
  if (!placement) return without;
  return without.map((d, idx) => (idx === placement.day - 1 ? putInSlot(d, mustVisitDraft(must, placement.slot)) : d));
}

/** Human list of a place's permitted slots, e.g. "morning or midday". */
export function slotList(place: Pick<PlannerPlace, "bestSlots" | "kind">): string {
  const labels = permittedSlots(place).map((s) => SLOT_LABELS[s]);
  return labels.length > 1 ? `${labels.slice(0, -1).join(", ")} or ${labels.at(-1)}` : labels[0];
}
