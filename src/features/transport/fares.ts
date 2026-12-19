import type { City, Mode } from "@/lib/schemas";
import { freeFlowCarKmh } from "@/lib/geo/route";
import { getTariffs, hasTariffs, type Tariffs } from "@/lib/seed/load";
import { inWindow, trafficMultiplier } from "./time";

/**
 * Pure fare functions (no I/O). Integer rupees, rounded at the end.
 * Values come from data/seed/<city>/tariffs.json (see docs/DATA.md).
 */

export interface Fare {
  minInr: number;
  maxInr: number;
  estimated: boolean;
}

/** Auto meter: base + max(0, km − baseKm) × perKm, × night multiplier. */
export function autoFare(t: Tariffs, km: number, departAt: string): number {
  const a = t.auto;
  const day = a.baseFareInr + Math.max(0, km - a.baseKm) * a.perKmInr;
  const mult = inWindow(departAt, a.night) ? a.night.multiplier : 1;
  return Math.round(day * mult);
}

/** Metro slab fare for in-vehicle km. */
export function metroFare(t: Tariffs, km: number): { fareInr: number; estimated: boolean; slabMaxKm: number | null } {
  const slab = t.metro.slabs.find((s) => s.maxKm === null || km <= s.maxKm) ?? t.metro.slabs[t.metro.slabs.length - 1];
  return { fareInr: slab.fareInr, estimated: slab.estimated || t.metro.estimated, slabMaxKm: slab.maxKm };
}

/** City bus (BMTC non-AC) estimate. */
export function busFare(t: Tariffs, km: number): number {
  const b = t.bus;
  return Math.round(Math.min(b.capInr, b.baseFareInr + Math.max(0, km - b.baseKm) * b.perKmInr));
}

/**
 * Airport bus (Vayu Vajra) estimate, rounded to ₹10 and then kept inside the
 * tariff's [minInr, maxInr] (rounding alone turned Mumbai's ₹151 floor into ₹150).
 */
export function airportBusFare(t: Tariffs, km: number): number {
  const a = t.airportBus;
  const rounded = Math.round((Math.max(0, km) * a.perKmInr) / 10) * 10;
  return Math.round(Math.min(a.maxInr, Math.max(a.minInr, rounded)));
}

export function cabSurge(t: Tariffs, departAt: string, multiplier: number): number {
  const peakOrNight = multiplier >= 1.8 || inWindow(departAt, t.auto.night);
  return Math.min(t.cab.surge.max, peakOrNight ? t.cab.surge.peakAndNight : t.cab.surge.offPeak);
}

/**
 * Cab band. low = base + km·perKm + min·perMin (low rates, no surge);
 * high = (same with high rates) × surge, surge ≤ 2.0 (MoRTH MVAG 2025 cap).
 */
export function cabFare(t: Tariffs, km: number, departAt: string, rideMinutes: number, multiplier: number): { minInr: number; maxInr: number } {
  const c = t.cab;
  const low = c.baseInr[0] + km * c.perKmInr[0] + rideMinutes * c.perMinInr[0];
  const highBase = c.baseInr[1] + km * c.perKmInr[1] + rideMinutes * c.perMinInr[1];
  const high = highBase * cabSurge(t, departAt, multiplier);
  return { minInr: Math.round(low), maxInr: Math.max(Math.round(low), Math.round(high)) };
}

/**
 * Public, pure fare helper (INTERFACES.md). Fare for ONE passenger / ONE
 * vehicle over `km`. Cities without their own tariffs use Bengaluru's table
 * and are always flagged `estimated`.
 */
export function fareFor(city: City, mode: Mode, km: number, departAt: string): Fare {
  const t = getTariffs(city);
  const own = hasTariffs(city);
  const d = Math.max(0, Number.isFinite(km) ? km : 0);
  switch (mode) {
    case "walk":
      return { minInr: 0, maxInr: 0, estimated: false };
    case "auto": {
      const f = autoFare(t, d, departAt);
      return { minInr: f, maxInr: f, estimated: t.auto.estimated || !own };
    }
    case "metro": {
      const m = metroFare(t, d);
      return { minInr: m.fareInr, maxInr: m.fareInr, estimated: m.estimated || !own };
    }
    case "bus": {
      const f = busFare(t, d);
      return { minInr: f, maxInr: f, estimated: t.bus.estimated || !own };
    }
    case "cab": {
      const mult = trafficMultiplier(city, departAt);
      const rideMin = d > 0 ? (d / freeFlowCarKmh(city, d)) * 60 * mult : 0;
      const f = cabFare(t, d, departAt, rideMin, mult);
      return { ...f, estimated: true };
    }
  }
}
