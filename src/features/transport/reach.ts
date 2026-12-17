import { z } from "zod";
import { City, HHMM, SafetyPref, type Mode, type TransportOption } from "@/lib/schemas";
import { getLandmark, getLandmarks } from "@/lib/seed/load";
import { compareLeg, TransportInputError } from "./index";
import { costMid } from "./scorer";
import { isNight, toMinutes } from "./time";
import { mainVehicle } from "./vehicles";

export const ReachRequest = z.object({
  city: City,
  fromLandmarkId: z.string(),
  departAt: HHMM,
  returnAt: HHMM.optional(),
  maxInr: z.number().int().min(0).max(5000),
  maxMinutes: z.number().int().min(1).max(240).optional(),
  walking: z.enum(["any", "limited", "no-walk-only"]).optional(),
  partySize: z.number().int().min(1).max(6).default(1),
  safety: SafetyPref.default("standard"),
});
export type ReachRequest = z.infer<typeof ReachRequest>;

interface ReachLeg {
  optionId: string;
  departAt: string;
  vehicle: Mode;
  modes: Mode[];
  label: string;
  costMinInr: number;
  costMaxInr: number;
  costEstimated: boolean;
  minutes: number;
  walkMeters: number;
  nightRules: boolean;
}

export interface ReachPlace extends ReachLeg {
  landmarkId: string;
  name: string;
  outbound: ReachLeg;
  inbound: ReachLeg | null;
}

type NoMatchReason = "unavailable" | "return-time" | "walking" | "budget" | "duration";

export interface Reach {
  maxInr: number;
  /** Places we could price from here, regardless of fare or filters. */
  total: number;
  /** Quickest first. */
  places: ReachPlace[];
  noMatchReasons: NoMatchReason[];
}

/** One-way compatibility helper. */
export function quickestWithin(options: TransportOption[], maxInr: number): TransportOption | null {
  return chooseReachJourney(options, null, { maxInr }, Infinity).journey?.outbound ?? null;
}

type Limits = Pick<ReachRequest, "maxInr" | "maxMinutes" | "walking">;

/** Find the quickest pair satisfying the combined bounds. The return must leave after the outbound arrives. */
export function chooseReachJourney(outbound: TransportOption[], inbound: TransportOption[] | null, limits: Limits, returnGap: number) {
  let best: { outbound: TransportOption; inbound: TransportOption | null } | null = null;
  let bestMinutes = Infinity;
  let bestMid = Infinity;
  let failure: NoMatchReason = "unavailable";
  const reasons: NoMatchReason[] = ["unavailable", "return-time", "walking", "budget", "duration"];

  for (const out of outbound) {
    for (const back of inbound ?? [null]) {
      if (out.excluded || back?.excluded) continue;
      const walkMeters = out.walkMeters + (back?.walkMeters ?? 0);
      const minutes = out.minutes + (back?.minutes ?? 0);
      const costMax = out.costMaxInr + (back?.costMaxInr ?? 0);
      const reason = back && out.minutes >= returnGap ? "return-time"
        : (limits.walking === "limited" && walkMeters > 1000) || (limits.walking === "no-walk-only" && (out.id === "walk" || back?.id === "walk")) ? "walking"
        : costMax > limits.maxInr ? "budget"
        : minutes > (limits.maxMinutes ?? Infinity) ? "duration"
        : null;
      if (reason) {
        if (reasons.indexOf(reason) > reasons.indexOf(failure)) failure = reason;
        continue;
      }
      const mid = costMid(out) + (back ? costMid(back) : 0);
      if (minutes < bestMinutes || (minutes === bestMinutes && mid < bestMid)) {
        best = { outbound: out, inbound: back };
        bestMinutes = minutes;
        bestMid = mid;
      }
    }
  }
  return best ? { journey: best, failure: null } : { journey: null, failure };
}

function summarize(option: TransportOption, departAt: string, routingSource: string, nightRules: boolean): ReachLeg {
  const { label, costMinInr, costMaxInr, minutes, modes, walkMeters } = option;
  const costEstimated = option.costEstimated || (costMaxInr > 0 && routingSource === "haversine");
  return { optionId: option.id, departAt, vehicle: mainVehicle(option), modes, label, costMinInr, costMaxInr, costEstimated, minutes, walkMeters, nightRules };
}

export async function reachWithin(req: ReachRequest): Promise<Reach> {
  if (!getLandmark(req.city, req.fromLandmarkId)) throw new TransportInputError(`Unknown from landmark "${req.fromLandmarkId}" for ${req.city}`);
  const returnGap = req.returnAt ? toMinutes(req.returnAt) - toMinutes(req.departAt) : Infinity;
  if (returnGap <= 0) throw new TransportInputError("Choose a later return departure on the same day.");

  const compare = (fromLandmarkId: string, toLandmarkId: string, departAt: string) => compareLeg({
    city: req.city, fromLandmarkId, toLandmarkId, departAt, from: null, to: null,
    preference: "cheapest", safety: req.safety, partySize: req.partySize, rainCheck: false,
  });
  const nightRules = (at: string) => req.safety === "high" && isNight(req.city, at);
  const places: ReachPlace[] = [];
  const rejected = new Set<NoMatchReason>();
  let total = 0;
  for (const l of getLandmarks(req.city)) {
    if (l.id === req.fromLandmarkId) continue;
    try {
      const out = await compare(req.fromLandmarkId, l.id, req.departAt);
      if (!out.options.length) continue;
      total++;
      const back = req.returnAt ? await compare(l.id, req.fromLandmarkId, req.returnAt) : null;
      const { journey, failure } = chooseReachJourney(out.options, back?.options ?? null, req, returnGap);
      if (!journey) {
        rejected.add(failure);
        continue;
      }
      const outbound = summarize(journey.outbound, req.departAt, out.routingSource, nightRules(req.departAt));
      const inbound = back && journey.inbound && req.returnAt ? summarize(journey.inbound, req.returnAt, back.routingSource, nightRules(req.returnAt)) : null;
      places.push({
        ...outbound, landmarkId: l.id, name: l.name, outbound, inbound,
        costMinInr: outbound.costMinInr + (inbound?.costMinInr ?? 0),
        costMaxInr: outbound.costMaxInr + (inbound?.costMaxInr ?? 0),
        minutes: outbound.minutes + (inbound?.minutes ?? 0),
        walkMeters: outbound.walkMeters + (inbound?.walkMeters ?? 0),
        costEstimated: outbound.costEstimated || (inbound?.costEstimated ?? false),
        nightRules: outbound.nightRules || (inbound?.nightRules ?? false),
      });
    } catch (err) {
      if (!(err instanceof TransportInputError)) throw err;
    }
  }
  places.sort((a, b) => a.minutes - b.minutes || a.name.localeCompare(b.name));
  return { maxInr: req.maxInr, total, places, noMatchReasons: [...rejected] };
}
