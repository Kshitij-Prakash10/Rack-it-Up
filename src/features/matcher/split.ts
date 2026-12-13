import type { Split, Vehicle } from "@/lib/schemas";

/** Seats per vehicle excluding the driver (assumption — VERIFY.md). */
export const CAPACITY: Record<Vehicle, number> = { auto: 3, cab: 4 };

export interface SplitInput {
  vehicle: Vehicle;
  companions: number;
  fareMinInr: number;
  fareMaxInr: number;
  bestSoloOptionLabel: string;
  /** cost of the best solo option (band midpoint, integer rupees) */
  bestSoloInr: number;
}

/**
 * Pure fare split (ARCHITECTURE §5.3). riders = min(1 + companions, vehicle capacity); per-head rounds up.
 * cheaperThanSolo is true only when the per-head HIGH end is below the best solo fare, so a range that
 * straddles the solo fare is never called cheaper.
 */
export function computeSplit(i: SplitInput): Split {
  const riders = Math.max(1, Math.min(1 + Math.max(0, Math.floor(i.companions)), CAPACITY[i.vehicle]));
  const totalFareMinInr = Math.round(i.fareMinInr);
  const totalFareMaxInr = Math.round(i.fareMaxInr);
  const perHeadMinInr = Math.ceil(totalFareMinInr / riders);
  const perHeadMaxInr = Math.ceil(totalFareMaxInr / riders);
  const bestSoloInr = Math.round(i.bestSoloInr);
  return {
    vehicle: i.vehicle,
    riders,
    totalFareMinInr,
    totalFareMaxInr,
    perHeadMinInr,
    perHeadMaxInr,
    bestSoloOptionLabel: i.bestSoloOptionLabel,
    bestSoloInr,
    cheaperThanSolo: perHeadMaxInr < bestSoloInr,
  };
}
