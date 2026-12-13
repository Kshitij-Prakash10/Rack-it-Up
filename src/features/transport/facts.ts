import type { Preference, TransportOption } from "@/lib/schemas";
import { costMid } from "./scorer";

/**
 * Grounded facts for the reason (ARCHITECTURE §4.4). Built ONLY from scorer
 * output; the LLM may use nothing else, and the validator checks that every
 * number in its reason appears here.
 */

export interface FactsContext {
  departAt: string;
  preference: Preference;
  night: boolean;
  precipProbability: number | null;
}

export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
export const walkKm = (o: Pick<TransportOption, "walkMeters">) => `${(o.walkMeters / 1000).toFixed(1)} km`;

export function formatCost(o: Pick<TransportOption, "costMinInr" | "costMaxInr" | "costEstimated">): string {
  const range = o.costMinInr === o.costMaxInr ? inr(o.costMinInr) : `${inr(o.costMinInr)}–${inr(o.costMaxInr)}`;
  return o.costEstimated ? `${range} est.` : range;
}

/** Recommended option = rank 1 non-excluded; runner-up = next non-excluded. */
export function topTwo(options: TransportOption[]): { best: TransportOption | undefined; runner: TransportOption | undefined } {
  const ok = options.filter((o) => !o.excluded).sort((a, b) => a.rank - b.rank);
  return { best: ok[0] ?? options[0], runner: ok[1] };
}

export function compareTo(best: TransportOption, other: TransportOption) {
  return {
    deltaMin: other.minutes - best.minutes, // negative → other is faster
    deltaInr: Math.round(costMid(other) - costMid(best)), // positive → other costs more
  };
}

export function buildFacts(options: TransportOption[], ctx: FactsContext): string[] {
  const { best, runner } = topTwo(options);
  if (!best) return [];
  const facts: string[] = [];
  facts.push(`preference: ${ctx.preference}, departing ${ctx.departAt}`);
  facts.push(`recommended: ${best.label}, ${formatCost(best)}, ${best.minutes} min, ${best.walkMeters} m walking, ${best.co2g} g CO2`);
  for (const o of options) {
    if (o.id === best.id) continue;
    if (o.excluded) facts.push(`not offered: ${o.label} — ${o.excludedReason}`);
    else facts.push(`option ${o.rank}: ${o.label}, ${formatCost(o)}, ${o.minutes} min, ${o.walkMeters} m walking`);
  }
  if (runner) {
    const { deltaMin, deltaInr } = compareTo(best, runner);
    const time = deltaMin < 0 ? `${-deltaMin} min faster` : deltaMin > 0 ? `${deltaMin} min slower` : "same time";
    const cost = deltaInr > 0 ? `${inr(deltaInr)} more` : deltaInr < 0 ? `${inr(-deltaInr)} cheaper` : "same cost";
    facts.push(`runner-up: ${runner.label} is ${time} and ${cost} than ${best.label}`);
  }
  if (ctx.night) {
    const longWalks = options.filter((o) => !o.excluded && o.penalties.nightWalk > 0 && o.id !== best.id);
    for (const o of longWalks) facts.push(`night: ${o.label} needs ${walkKm(o)} of walking after dark, so it ranks lower`);
    const nightBus = options.filter((o) => !o.excluded && o.penalties.nightBus > 0);
    for (const o of nightBus) facts.push(`night: ${o.label} runs less often late, so waits are longer`);
  }
  const road = options.find((o) => o.trafficMultiplier > 1);
  if (road) facts.push(`est. traffic: road trips take ${road.trafficMultiplier}x free-flow time at ${ctx.departAt}`);
  if (ctx.precipProbability !== null) {
    facts.push(
      ctx.precipProbability > 60
        ? `rain: ${ctx.precipProbability}% chance of rain, walking and autos rank lower`
        : `rain: ${ctx.precipProbability}% chance of rain`,
    );
  }
  if (options.some((o) => o.costEstimated)) facts.push("fares marked est. are estimates; cab fares vary with surge");
  return facts;
}
