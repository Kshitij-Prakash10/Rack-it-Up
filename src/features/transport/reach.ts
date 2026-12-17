import { z } from "zod";
import { City, HHMM, SafetyPref, type Mode, type TransportOption } from "@/lib/schemas";
import { getLandmark, getLandmarks } from "@/lib/seed/load";
import { compareLeg, TransportInputError } from "./index";
import { costMid } from "./scorer";
import { mainVehicle } from "./vehicles";

/** "Where can ₹50 take me?" — every place in the city within a budget. Offline (cached routes) and no LLM. */

export const ReachRequest = z.object({
  city: City,
  fromLandmarkId: z.string(),
  departAt: HHMM,
  maxInr: z.number().int().min(0).max(5000),
  partySize: z.number().int().min(1).max(6).default(1),
  safety: SafetyPref.default("standard"),
});
export type ReachRequest = z.infer<typeof ReachRequest>;

export interface ReachPlace {
  landmarkId: string;
  name: string;
  vehicle: Mode;
  label: string;
  costMinInr: number;
  costMaxInr: number;
  costEstimated: boolean;
  minutes: number;
}

export interface Reach {
  maxInr: number;
  /** places we could price from here, whatever the fare */
  total: number;
  /** quickest first */
  places: ReachPlace[];
}

/** Quickest ride whose whole fare range fits the budget, so the place really is within it. */
export function quickestWithin(options: TransportOption[], maxInr: number): TransportOption | null {
  return options.filter((o) => !o.excluded && o.costMaxInr <= maxInr).sort((a, b) => a.minutes - b.minutes || costMid(a) - costMid(b))[0] ?? null;
}

export async function reachWithin(req: ReachRequest): Promise<Reach> {
  if (!getLandmark(req.city, req.fromLandmarkId)) throw new TransportInputError(`Unknown from landmark "${req.fromLandmarkId}" for ${req.city}`);
  const places: ReachPlace[] = [];
  let total = 0;
  for (const l of getLandmarks(req.city)) {
    if (l.id === req.fromLandmarkId) continue;
    let options: TransportOption[];
    try {
      ({ options } = await compareLeg({
        city: req.city, fromLandmarkId: req.fromLandmarkId, toLandmarkId: l.id, from: null, to: null,
        departAt: req.departAt, preference: "cheapest", safety: req.safety, partySize: req.partySize, rainCheck: false,
      }));
    } catch (err) {
      if (err instanceof TransportInputError) continue; // too far to compare
      throw err;
    }
    if (options.length === 0) continue;
    total++;
    const o = quickestWithin(options, req.maxInr);
    if (o) {
      const { label, costMinInr, costMaxInr, costEstimated, minutes } = o;
      places.push({ landmarkId: l.id, name: l.name, vehicle: mainVehicle(o), label, costMinInr, costMaxInr, costEstimated, minutes });
    }
  }
  places.sort((a, b) => a.minutes - b.minutes || a.name.localeCompare(b.name));
  return { maxInr: req.maxInr, total, places };
}
