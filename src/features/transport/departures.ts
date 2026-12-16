import type { SafetyPref, TransportRequest } from "@/lib/schemas";
import { compareLeg } from "./index";
import { costMid } from "./scorer";
import { isNight, toMinutes } from "./time";

/** The scorer's pick for one departure time. */
export interface DepartureSlot {
  at: string;
  label: string;
  costMinInr: number;
  costMaxInr: number;
  costEstimated: boolean;
  minutes: number;
  night: boolean;
}

export interface DepartureTimes {
  slots: DepartureSlot[];
  /** A nearby time that is better without a trade-off; null when there is none. */
  suggestion: { at: string; minutesSaved: number; inrSaved: number } | null;
  /** A better time exists, but only after dark and night rules are on. */
  nightSkipped: boolean;
}

/** Minutes around the chosen time. */
const OFFSETS_MIN = [-60, -30, 0, 30, 60, 90, 120];
/** Smaller gains than these are within the noise of the estimates. */
const MIN_MINUTES_SAVED = 5;
const MIN_INR_SAVED = 10;

/** Shift "HH:MM" by minutes, wrapping at midnight. */
export function shiftTime(at: string, by: number): string {
  const m = (toMinutes(at) + by + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/**
 * Best nearby time, compared pick against pick. It must be no slower and no
 * dearer than leaving at `at`, with a real gain in one of them. With night
 * rules on, a time after dark is never suggested.
 */
export function suggestDeparture(slots: DepartureSlot[], at: string, safety: SafetyPref): Pick<DepartureTimes, "suggestion" | "nightSkipped"> {
  const now = slots.find((s) => s.at === at);
  if (!now) return { suggestion: null, nightSkipped: false };
  const gap = (t: string) => {
    const d = Math.abs(toMinutes(t) - toMinutes(at));
    return Math.min(d, 1440 - d);
  };
  const better = slots
    .map((s) => ({ at: s.at, night: s.night, minutesSaved: now.minutes - s.minutes, inrSaved: Math.round(costMid(now) - costMid(s)) }))
    .filter((s) => s.minutesSaved >= 0 && s.inrSaved >= 0 && (s.minutesSaved >= MIN_MINUTES_SAVED || s.inrSaved >= MIN_INR_SAVED))
    .sort((a, b) => b.minutesSaved - a.minutesSaved || b.inrSaved - a.inrSaved || gap(a.at) - gap(b.at));
  const best = better.find((s) => safety !== "high" || !s.night);
  return {
    suggestion: best ? { at: best.at, minutesSaved: best.minutesSaved, inrSaved: best.inrSaved } : null,
    nightSkipped: !best && better.length > 0,
  };
}

/** Score the same leg at several times around `departAt`. Never calls the LLM. */
export async function compareDepartures(req: TransportRequest, opts: { network?: boolean } = {}): Promise<DepartureTimes> {
  const slotAt = async (at: string): Promise<DepartureSlot | null> => {
    const res = await compareLeg({ ...req, departAt: at }, { network: opts.network, withReason: false });
    const pick = res.options.find((o) => o.id === res.recommendedId);
    if (!pick) return null;
    const { label, costMinInr, costMaxInr, costEstimated, minutes } = pick;
    return { at, label, costMinInr, costMaxInr, costEstimated, minutes, night: isNight(req.city, at) };
  };
  // The chosen time goes first: it fills the route and weather caches (or trips their cool-downs) for the rest.
  const chosen = await slotAt(req.departAt);
  const all = await Promise.all(OFFSETS_MIN.map((by) => (by === 0 ? chosen : slotAt(shiftTime(req.departAt, by)))));
  const slots = all.filter((s) => s !== null);
  return { slots, ...suggestDeparture(slots, req.departAt, req.safety) };
}
