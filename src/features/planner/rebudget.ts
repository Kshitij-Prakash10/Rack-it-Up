import type { DiffEntry, Itinerary, Leg, Mode, Preference, RebudgetRequest, RebudgetResponse } from "@/lib/schemas";
import { computeTotals, inferPartySize, isNight, isWithinBudget } from "./totals";
import { defaultAlternatives } from "./alternatives";

/**
 * Deterministic budget re-optimiser (ARCHITECTURE §3.4). No LLM, no network.
 *
 * Lowering the budget: while total > budget, swap the leg whose next-cheaper
 * option has the best ₹ saved / extra minute. Raising it: upgrade the leg with
 * the best minutes saved / ₹ while it still fits. Night hard rule: never swap
 * INTO a walk segment > 500 m or a bus segment at night (applied to every
 * night leg — the itinerary doesn't carry the safety flag, so we stay strict).
 */

export interface LegAlternative {
  optionId: string;
  label: string;
  mode: Mode;
  costInr: number;
  minutes: number;
  co2g: number;
  /** longest single walk segment, metres */
  maxWalkM: number;
  hasBus: boolean;
  excluded: boolean;
}

export type AlternativesFn = (leg: Leg, ctx: { city: Itinerary["city"]; partySize: number }) => LegAlternative[];

function nightUnsafe(leg: Leg, alt: LegAlternative): boolean {
  return isNight(leg.departAt) && (alt.maxWalkM > 500 || alt.hasBus);
}

function asAlt(leg: Leg): LegAlternative {
  return {
    optionId: leg.chosenOptionId,
    label: leg.chosenLabel,
    mode: leg.chosenMode,
    costInr: leg.costInr,
    minutes: leg.minutes,
    co2g: leg.co2g,
    maxWalkM: 0,
    hasBus: false,
    excluded: false,
  };
}

function applyAlt(leg: Leg, alt: LegAlternative): Leg {
  return {
    ...leg,
    chosenMode: alt.mode,
    chosenOptionId: alt.optionId,
    chosenLabel: alt.label,
    costInr: Math.round(alt.costInr),
    minutes: Math.round(alt.minutes),
    co2g: Math.round(alt.co2g),
  };
}

function reasonFor(fromLabel: string, toLabel: string, day: number, deltaInr: number, deltaMinutes: number, night: boolean): string {
  if (deltaInr < 0) {
    const time = deltaMinutes > 0 ? `, ${deltaMinutes} min longer` : deltaMinutes < 0 ? `, ${-deltaMinutes} min faster` : "";
    const safe = night ? " Night-safe option kept (no long walks or buses after 21:00)." : "";
    return `Swapped ${fromLabel} → ${toLabel} on day ${day}: saves ₹${-deltaInr}${time}.${safe}`;
  }
  return `Upgraded ${fromLabel} → ${toLabel} on day ${day}: ${-deltaMinutes} min faster for ₹${deltaInr} more.`;
}

export function rebudgetWith(req: RebudgetRequest, alternatives: AlternativesFn): RebudgetResponse {
  const it = req.itinerary;
  const budget = req.newBudgetInr;
  const preference: Preference = req.preference;
  const partySize = inferPartySize(it);
  const original = new Map(it.legs.map((l) => [l.id, l]));
  const legs = it.legs.map((l) => ({ ...l }));

  // candidate options per leg (current option always present)
  const options = legs.map((leg) => {
    const alts = alternatives(leg, { city: it.city, partySize }).filter((a) => !a.excluded);
    if (!alts.some((a) => a.optionId === leg.chosenOptionId)) alts.push(asAlt(leg));
    return alts;
  });

  const activities = computeTotals(it.items, [], partySize, 0).activitiesInr;
  const transport = () => legs.reduce((s, l) => s + l.costInr, 0);
  const total = () => activities + transport();

  const MAX_STEPS = 200;
  if (total() > budget) {
    for (let step = 0; step < MAX_STEPS && total() > budget; step++) {
      let best: { i: number; alt: LegAlternative; ratio: number } | null = null;
      legs.forEach((leg, i) => {
        const cheaper = options[i]
          .filter((a) => a.costInr < leg.costInr && !nightUnsafe(leg, a))
          .sort((a, b) => b.costInr - a.costInr || a.minutes - b.minutes || a.optionId.localeCompare(b.optionId));
        const next = cheaper[0];
        if (!next) return;
        const saved = leg.costInr - next.costInr;
        const extra = next.minutes - leg.minutes;
        const ratio = extra <= 0 ? saved * 1000 + -extra : saved / extra;
        if (!best || ratio > best.ratio || (ratio === best.ratio && leg.id < legs[best.i].id)) best = { i, alt: next, ratio };
      });
      if (!best) break;
      const { i, alt } = best as { i: number; alt: LegAlternative };
      legs[i] = applyAlt(legs[i], alt);
    }
  } else if (budget > (it.budgetInr ?? it.totals.totalInr) && preference !== "cheapest") {
    for (let step = 0; step < MAX_STEPS; step++) {
      let best: { i: number; alt: LegAlternative; ratio: number } | null = null;
      const headroom = budget - total();
      legs.forEach((leg, i) => {
        for (const a of options[i]) {
          const extraInr = a.costInr - leg.costInr;
          const savedMin = leg.minutes - a.minutes;
          if (savedMin < 5 || extraInr <= 0 || extraInr > headroom || nightUnsafe(leg, a)) continue;
          const ratio = savedMin / extraInr;
          if (!best || ratio > best.ratio || (ratio === best.ratio && leg.id < legs[best.i].id)) best = { i, alt: a, ratio };
        }
      });
      if (!best) break;
      const { i, alt } = best as { i: number; alt: LegAlternative };
      legs[i] = applyAlt(legs[i], alt);
    }
  }

  const diff: DiffEntry[] = [];
  for (const leg of legs) {
    const before = original.get(leg.id)!;
    if (before.chosenOptionId === leg.chosenOptionId && before.costInr === leg.costInr) continue;
    const deltaInr = leg.costInr - before.costInr;
    const deltaMinutes = leg.minutes - before.minutes;
    diff.push({
      legId: leg.id,
      day: leg.day,
      fromMode: before.chosenMode,
      toMode: leg.chosenMode,
      fromLabel: before.chosenLabel,
      toLabel: leg.chosenLabel,
      deltaInr,
      deltaMinutes,
      reason: reasonFor(before.chosenLabel, leg.chosenLabel, leg.day, deltaInr, deltaMinutes, isNight(leg.departAt)),
    });
  }

  const totals = computeTotals(it.items, legs, partySize, it.totals.co2AllCabG);
  const withinBudget = isWithinBudget(totals.totalInr, budget);
  const warnings = it.warnings.filter((w) => !/budget|skipping/i.test(w));
  if (!withinBudget) {
    const priciest = [...it.items]
      .filter((i) => (i.kind === "visit" || i.kind === "food") && (i.estCostInr ?? 0) > 0)
      .sort((a, b) => (b.estCostInr ?? 0) - (a.estCostInr ?? 0))[0];
    const tip = priciest ? ` Skipping ${priciest.title} would save ~₹${(priciest.estCostInr ?? 0) * partySize}.` : "";
    warnings.push(`Even with the cheapest night-safe legs the trip is ~₹${totals.totalInr}, over your ₹${budget} budget.${tip}`);
  }

  return {
    itinerary: { ...it, budgetInr: budget, legs, totals, withinBudget, warnings },
    diff,
    savedInr: -diff.reduce((s, d) => s + d.deltaInr, 0),
    feasible: withinBudget,
  };
}

export function rebudget(req: RebudgetRequest): RebudgetResponse {
  return rebudgetWith(req, defaultAlternatives);
}
