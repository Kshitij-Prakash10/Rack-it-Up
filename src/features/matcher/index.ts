import { compareLeg, fareFor } from "@/features/transport";
import { getLandmark } from "@/lib/seed/load";
import type { Companion, MatchRequest, MatchResponse, Split } from "@/lib/schemas";
import { budgetBand, explain, templateWhy } from "./explain";
import { filterCandidates, haversineKm, type Locate } from "./filters";
import { getProfiles } from "./profiles";
import { rankCandidates, scoreCandidate, type Scored } from "./score";
import { computeSplit } from "./split";

export { getProfiles } from "./profiles";
export { filterCandidates, passesHardFilters } from "./filters";
export { scoreCandidate, rankCandidates } from "./score";
export { computeSplit, CAPACITY } from "./split";

export const TOP_N = 3;
/** Road distance ≈ straight line × 1.3 when no routed option is available. */
const ROAD_FACTOR = 1.3;

export class UnknownLandmarkError extends Error {
  constructor(public readonly landmarkId: string) {
    super(`Unknown landmark: ${landmarkId}`);
    this.name = "UnknownLandmarkError";
  }
}

const mid = (min: number, max: number) => Math.round((min + max) / 2);

async function splitFor(req: MatchRequest, companions: number): Promise<Split> {
  const from = getLandmark(req.city, req.fromLandmarkId)!;
  const to = getLandmark(req.city, req.toLandmarkId)!;
  let fare: { min: number; max: number } | null = null;
  let solo: { label: string; inr: number } | null = null;
  try {
    const t = await compareLeg(
      { city: req.city, fromLandmarkId: req.fromLandmarkId, toLandmarkId: req.toLandmarkId, from: null, to: null, departAt: req.departAt, preference: "balanced", safety: "standard", partySize: 1, rainCheck: false },
      { network: false, withReason: false },
    );
    const vehicleOpt = t.options.find((o) => o.modes.length === 1 && o.modes[0] === req.vehicle) ?? t.options.find((o) => o.modes.includes(req.vehicle));
    if (vehicleOpt) fare = { min: vehicleOpt.costMinInr, max: vehicleOpt.costMaxInr };
    const rec = t.options.find((o) => o.id === t.recommendedId) ?? t.options.find((o) => !o.excluded);
    if (rec) solo = { label: rec.label, inr: mid(rec.costMinInr, rec.costMaxInr) };
  } catch (err) {
    console.warn("[matcher] compareLeg failed, using fare formula:", (err as Error).message?.slice(0, 200));
  }
  if (!fare || !solo) {
    const km = haversineKm(from, to) * ROAD_FACTOR;
    const f = fareFor(req.city, req.vehicle, km, req.departAt);
    fare ??= { min: f.minInr, max: f.maxInr };
    solo ??= { label: req.vehicle === "cab" ? "Cab (solo)" : "Auto (solo)", inr: mid(f.minInr, f.maxInr) };
  }
  return computeSplit({ vehicle: req.vehicle, companions, fareMinInr: fare.min, fareMaxInr: fare.max, bestSoloOptionLabel: solo.label, bestSoloInr: solo.inr });
}

async function toCompanion(req: MatchRequest, s: Scored, withWhy: boolean): Promise<Companion> {
  const facts = {
    sharedInterests: s.sharedInterests,
    userBudgetBand: budgetBand(req.user.dailyBudgetInr),
    companionBudgetBand: budgetBand(s.profile.dailyBudgetInr),
    userStyle: req.user.style,
    companionStyle: s.profile.style,
    minutesApart: s.minutesApart,
  };
  const { why, whySource } = withWhy ? await explain(facts) : { why: templateWhy(facts), whySource: "template" as const };
  return {
    profileId: s.profile.id,
    firstName: s.profile.firstName,
    college: s.profile.college,
    departAt: s.profile.departAt,
    minutesApart: s.minutesApart,
    score: s.score,
    components: s.components,
    sharedInterests: s.sharedInterests,
    why,
    whySource,
  };
}

/** Same-leg companions (ARCHITECTURE §5): hard filters → score → top 3 → split → optional LLM "why". */
export async function findCompanions(req: MatchRequest, opts: { withWhy?: boolean } = {}): Promise<MatchResponse> {
  for (const id of [req.fromLandmarkId, req.toLandmarkId]) {
    if (!getLandmark(req.city, id)) throw new UnknownLandmarkError(id);
  }
  const locate: Locate = (id) => getLandmark(req.city, id);
  const top = rankCandidates(
    filterCandidates(req, getProfiles(req.city), locate).map((p) => scoreCandidate(req.user, req.departAt, req.windowMinutes, p)),
  ).slice(0, TOP_N);

  const [companions, split] = await Promise.all([
    Promise.all(top.map((s) => toCompanion(req, s, opts.withWhy ?? false))),
    splitFor(req, top.length),
  ]);
  return { companions, split, demoData: true };
}
