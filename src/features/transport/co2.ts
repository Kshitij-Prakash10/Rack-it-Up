import type { City, Mode } from "@/lib/schemas";
import { getTariffs } from "@/lib/seed/load";

/** Pure CO2 helpers. Grams, rounded at the end. */

export function co2Factor(city: City, mode: Mode): { gPerPkm: number; estimated: boolean; sourceIds: string[] } {
  const f = getTariffs(city).co2.factors[mode];
  return { gPerPkm: f.value, estimated: f.estimated, sourceIds: f.sourceIds };
}

/**
 * CO2 for one segment. Shared vehicles (auto, cab) count per vehicle — riders
 * sharing one vehicle don't multiply emissions; transit counts per passenger.
 */
export function segmentCo2g(city: City, mode: Mode, km: number, partySize: number, vehicles: number): number {
  const { gPerPkm } = co2Factor(city, mode);
  const units = mode === "auto" || mode === "cab" ? vehicles : partySize;
  return gPerPkm * Math.max(0, km) * units;
}

/** CO2 if the leg were taken by cab (for the "saved vs all-cab" badge). */
export function cabCo2g(city: City, km: number, partySize = 1): number {
  const t = getTariffs(city);
  return Math.round(segmentCo2g(city, "cab", km, partySize, Math.ceil(partySize / t.cab.maxPassengers)));
}
