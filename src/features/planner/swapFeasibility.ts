import type { Itinerary, ItineraryItem, Leg } from "@/lib/schemas";

/**
 * Pure schedule guard for the budget re-optimiser. No I/O.
 *
 * Published departures never move, so a slower ride is only acceptable when
 * its arrival plus the time spent at the destination still makes the next
 * published departure. Because departures are fixed, each leg gets its own
 * window of allowed ride minutes; a candidate timeline fits when every leg's
 * minutes sit inside its window.
 *
 * The rules mirror buildLegs (plan.ts): absolute minutes from day 1, the next
 * departure waits for arrival + seeded visit duration, an activity must end
 * before its day's midnight, and stay/transit stops take no time. A ride must
 * also arrive on the same calendar day as before, so "arrives after midnight"
 * labels stay true. Whenever the gap after a leg can't be identified
 * (unknown visit, repeated stop at one place, out-of-order clocks), that leg
 * may not get slower at all.
 */

const DAY = 24 * 60;

/** Minutes the traveller stays at an item before leaving, or null when it can't be identified. */
export type DwellFn = (item: ItineraryItem) => number | null;

export interface MinutesWindow {
  /** shortest ride that keeps the arrival on the same calendar day */
  minMinutes: number;
  /** longest ride that still fits the fixed schedule (never below the current ride) */
  maxMinutes: number;
  /** false when the stop after this leg couldn't be identified: no slower ride allowed */
  verified: boolean;
}

function clock(hhmm: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

/** Absolute departure minutes from day 1 00:00, or null when the legs are not in a schedulable order. */
export function absoluteDepartures(legs: Leg[]): number[] | null {
  const departures: number[] = [];
  for (const leg of legs) {
    const time = clock(leg.departAt);
    if (time === null || !Number.isInteger(leg.day) || leg.day < 1) return null;
    departures.push((leg.day - 1) * DAY + time);
  }
  // An evening transfer on the day before day 1 is published as day 1 with a later clock than the next ride.
  // (buildLegs only does this for transfers leaving at 17:00 or later.)
  if (legs.length > 1 && legs[0].day === 1 && legs[1].day === 1 && departures[0] >= 17 * 60 && departures[0] > departures[1]) departures[0] -= DAY;
  for (let i = 1; i < departures.length; i++) if (departures[i] < departures[i - 1]) return null;
  return departures;
}

export interface LegStop {
  /** the itinerary item this leg arrives at, or null when it can't be matched */
  item: ItineraryItem | null;
  /** minutes spent there before the next ride can leave, or null when unidentifiable */
  dwell: number | null;
}

/** Match each leg (in order) to the item it arrives at, using the day, item order and both endpoints. */
export function stopsAfterLegs(it: Itinerary, dwell: DwellFn): LegStop[] {
  const byDay = new Map<number, ItineraryItem[]>();
  for (const item of it.items) byDay.set(item.day, [...(byDay.get(item.day) ?? []), item]);
  for (const items of byDay.values()) items.sort((a, b) => a.order - b.order);
  const cursor = new Map<number, number>();

  return it.legs.map((leg) => {
    const items = byDay.get(leg.day) ?? [];
    let found = -1;
    for (let j = Math.max(1, cursor.get(leg.day) ?? 1); j < items.length; j++) {
      if (items[j].placeLandmarkId === leg.toLandmarkId && items[j - 1].placeLandmarkId === leg.fromLandmarkId) {
        found = j;
        break;
      }
    }
    if (found < 0) return { item: null, dwell: null };
    cursor.set(leg.day, found + 1);
    const item = items[found];
    // A second stop at the same place waits for its own time slot, which the itinerary no longer records.
    if (items[found + 1]?.placeLandmarkId === leg.toLandmarkId) return { item, dwell: null };
    const minutes = dwell(item);
    return { item, dwell: minutes === null || !Number.isFinite(minutes) || minutes < 0 ? null : minutes };
  });
}

/** Allowed ride minutes per leg (same order as it.legs), with every departure held fixed. */
export function scheduleWindows(it: Itinerary, dwell: DwellFn): MinutesWindow[] {
  const departures = absoluteDepartures(it.legs);
  const stops = stopsAfterLegs(it, dwell);

  return it.legs.map((leg, i) => {
    const current = leg.minutes;
    if (!departures) return { minMinutes: current, maxMinutes: current, verified: false };
    const depart = departures[i];
    const arrivalDay = Math.floor((depart + current) / DAY);
    const minMinutes = Math.min(current, arrivalDay * DAY - depart);
    const { item: stop, dwell: wait } = stops[i];
    if (wait === null || !stop) return { minMinutes, maxMinutes: current, verified: false };

    let latestArrival = (arrivalDay + 1) * DAY - 1; // stay on the same calendar day
    if (i + 1 < departures.length) latestArrival = Math.min(latestArrival, departures[i + 1] - wait);
    const activity = stop.kind === "visit" || stop.kind === "food";
    if (activity) latestArrival = Math.min(latestArrival, leg.day * DAY - 1 - wait); // finish before midnight
    return { minMinutes, maxMinutes: Math.max(current, latestArrival - depart), verified: true };
  });
}

export function minutesFit(window: MinutesWindow, minutes: number): boolean {
  return minutes >= window.minMinutes && minutes <= window.maxMinutes;
}

/** The whole candidate timeline fits when every leg's ride fits its window. */
export function fitsSchedule(windows: MinutesWindow[], legs: Leg[]): boolean {
  return legs.length === windows.length && legs.every((leg, i) => minutesFit(windows[i], leg.minutes));
}
