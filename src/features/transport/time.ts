import type { City, Mode, TimeSlot } from "@/lib/schemas";
import { getTariffs, type Tariffs } from "@/lib/seed/load";

/** Pure time helpers. Times are local IST "HH:MM"; no timezone math. */

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return ((h || 0) * 60 + (m || 0)) % 1440;
}

/** Is `hhmm` inside [from, to)? Handles windows that wrap midnight (22:00–05:00). */
export function inWindow(hhmm: string, w: { from: string; to: string }): boolean {
  const t = toMinutes(hhmm);
  const a = toMinutes(w.from);
  const b = toMinutes(w.to);
  return a <= b ? t >= a && t < b : t >= a || t < b;
}

const SLOT_ORDER: TimeSlot[] = ["early_morning", "morning_peak", "midday", "evening_peak", "night", "late_night"];

export function timeSlotFor(departAt: string, city: City = "bengaluru"): TimeSlot {
  const slots = getTariffs(city).traffic.slots;
  return SLOT_ORDER.find((s) => inWindow(departAt, slots[s])) ?? "midday";
}

/** Estimated traffic multiplier on free-flow car time ("est. traffic"). */
export function trafficMultiplier(city: City, departAt: string): number {
  return getTariffs(city).traffic.slots[timeSlotFor(departAt, city)].multiplier;
}

export function maxTrafficMultiplier(city: City): number {
  return Math.max(...Object.values(getTariffs(city).traffic.slots).map((s) => s.multiplier));
}

/** Night for safety penalties (≥ 21:00 or < 05:00 by default). */
export function isNight(city: City, departAt: string): boolean {
  return inWindow(departAt, getTariffs(city).nightPenaltyWindow);
}

/** Minutes for a road vehicle given free-flow car minutes. Auto is a little slower and speed-capped. */
export function roadMinutes(t: Tariffs, mode: Extract<Mode, "auto" | "cab">, km: number, carFreeFlowMin: number, multiplier: number): number {
  if (km <= 0) return 0;
  if (mode === "cab") return carFreeFlowMin * multiplier;
  const autoFree = Math.max(carFreeFlowMin / t.speeds.autoSpeedFactor, (km / t.speeds.autoMaxKmh) * 60);
  return autoFree * multiplier;
}

export function walkMinutes(t: Tariffs, km: number): number {
  return (km / t.speeds.walkKmh) * 60;
}
