import type { Mode, Preference, TransportOption } from "@/lib/schemas";
import { getTariffs } from "@/lib/seed/load";
import { co2Factor, segmentCo2g } from "./co2";
import { buildDrafts, effectiveWeights, finalize, rankOptions, scoreParts, vehiclesFor, WEIGHTS, type LegContext, type ScoreParts, type SegCalc, type Weights } from "./scorer";
import { isNight, trafficMultiplier } from "./time";

/**
 * "How we calculated this": the inputs, tariff values and score parts behind
 * every ranked option. Pure (no I/O). Built from the same drafts and score
 * function as the ranking, so every rupee, minute and gram matches the card.
 */

export interface SegmentExplain {
  mode: Mode;
  km: number;
  minutes: number;
  costMinInr: number;
  costMaxInr: number;
  co2g: number;
  gPerPkm: number;
  /** people (transit) or vehicles (auto, cab) the CO2 factor is multiplied by */
  co2Units: number;
  calc: SegCalc;
}

export interface OptionExplain {
  id: string;
  rank: number;
  excluded: boolean;
  costMinInr: number;
  costMaxInr: number;
  minutes: number;
  minutesFreeFlow: number;
  co2g: number;
  segments: SegmentExplain[];
  score: number;
  parts: ScoreParts;
}

export interface LegExplain {
  preference: Preference;
  departAt: string;
  partySize: number;
  night: boolean;
  /** weights for the chosen preference before the night safety boost */
  baseWeights: Weights;
  /** weights actually used (safety ×2 after dark, renormalised) */
  weights: Weights;
  trafficMultiplier: number;
  precipProbability: number | null;
  options: OptionExplain[];
}

const round = (n: number) => Math.round(n);
const r1 = (n: number) => Math.round(n * 10) / 10;

export function explainLeg(ctx: LegContext): LegExplain {
  const t = getTariffs(ctx.city);
  const party = Math.max(1, ctx.partySize);
  const drafts = buildDrafts(ctx);
  const ranked: TransportOption[] = rankOptions(drafts.map((d) => finalize(ctx, d)), ctx);
  const parts = scoreParts(ranked, ctx);
  const byId = new Map(drafts.map((d) => [d.id, d]));

  return {
    preference: ctx.preference,
    departAt: ctx.departAt,
    partySize: party,
    night: isNight(ctx.city, ctx.departAt),
    baseWeights: WEIGHTS[ctx.preference] ?? WEIGHTS.balanced,
    weights: effectiveWeights(ctx),
    trafficMultiplier: trafficMultiplier(ctx.city, ctx.departAt),
    precipProbability: ctx.precipProbability,
    options: ranked.map((o) => {
      const d = byId.get(o.id)!;
      return {
        id: o.id,
        rank: o.rank,
        excluded: o.excluded,
        costMinInr: o.costMinInr,
        costMaxInr: o.costMaxInr,
        minutes: o.minutes,
        minutesFreeFlow: o.minutesFreeFlow,
        co2g: o.co2g,
        score: o.score,
        parts: parts.get(o.id)!,
        segments: d.segs.map((s) => {
          const vehicles = vehiclesFor(t, s.mode, party);
          return {
            mode: s.mode,
            km: r1(s.km),
            minutes: round(s.minutes),
            costMinInr: round(s.costMin),
            costMaxInr: round(s.costMax),
            co2g: round(segmentCo2g(ctx.city, s.mode, s.km, party, vehicles)),
            gPerPkm: co2Factor(ctx.city, s.mode).gPerPkm,
            co2Units: s.mode === "auto" || s.mode === "cab" ? vehicles : party,
            calc: s.calc,
          };
        }),
      };
    }),
  };
}
