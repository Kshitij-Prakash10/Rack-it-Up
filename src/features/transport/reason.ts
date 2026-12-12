import type { TransportOption } from "@/lib/schemas";
import { compareTo, formatCost, inr, topTwo, type FactsContext } from "./facts";
import { costMid } from "./scorer";

/** Grounded 1–2 sentence reason: LLM from facts only (validated) → template fallback. */

/** Numbers in a string, commas stripped ("₹1,290" → "1290", "1.5x" → "1.5"). */
export function numbersIn(text: string): string[] {
  return (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => String(Number(n.replace(/,/g, ""))));
}

const BANNED = /live traffic|guaranteed|100% safe|completely safe|verified|ondc|first ever/i;

/** Every number in the reason must appear in the facts; no banned claims. */
export function makeValidator(facts: string[]): (text: string) => boolean {
  const allowed = new Set(numbersIn(facts.join(" \n ")));
  return (text) => !BANNED.test(text) && numbersIn(text).every((n) => allowed.has(n));
}

function trait(best: TransportOption, pool: TransportOption[]): string {
  const cheapest = pool.every((o) => costMid(best) <= costMid(o));
  const fastest = pool.every((o) => best.minutes <= o.minutes);
  const greenest = pool.every((o) => best.co2g <= o.co2g);
  if (cheapest && fastest) return "both the cheapest and the fastest option";
  if (cheapest) return "the cheapest option";
  if (fastest) return "the fastest option";
  if (greenest) return "the lowest-CO2 option";
  return "the best balance of cost, time and comfort";
}

function whyRunnerLost(best: TransportOption, runner: TransportOption): string {
  const { deltaMin, deltaInr } = compareTo(best, runner);
  const faster = deltaMin < 0;
  const pricier = deltaInr > 0;
  if (faster && pricier) return `${runner.label} is ${-deltaMin} min faster but costs about ${inr(deltaInr)} more.`;
  if (!faster && !pricier && deltaInr < 0) {
    return deltaMin > 0
      ? `${runner.label} saves about ${inr(-deltaInr)} but takes ${deltaMin} min longer.`
      : `${runner.label} saves about ${inr(-deltaInr)} for a similar time.`;
  }
  if (faster && !pricier) {
    if (runner.penalties.nightWalk > 0) return `${runner.label} is cheaper, but it means ${runner.walkMeters} m of walking after dark.`;
    if (runner.penalties.nightBus > 0) return `${runner.label} is cheaper, but buses run less often this late.`;
    if (runner.penalties.rain > 0) return `${runner.label} is cheaper, but rain is likely.`;
    return `${runner.label} is close behind on cost and time.`;
  }
  if (deltaMin > 0 && pricier) return `${runner.label} costs about ${inr(deltaInr)} more and takes ${deltaMin} min longer.`;
  return `${runner.label} is the next best choice.`;
}

export function templateReason(options: TransportOption[], ctx: FactsContext): string {
  const { best, runner } = topTwo(options);
  if (!best) return "No transport option is available for this leg.";
  const pool = options.filter((o) => !o.excluded);
  const cost = best.costMaxInr === 0 ? "free" : formatCost(best);
  let text = `${best.label} is ${trait(best, pool.length ? pool : [best])}: ${cost}, ${best.minutes} min.`;
  if (runner) text += ` ${whyRunnerLost(best, runner)}`;
  if (ctx.night) {
    const skipped = options.find((o) => o.id !== best.id && o.penalties.nightWalk > 0 && o.id !== runner?.id);
    if (skipped && best.penalties.nightWalk === 0) {
      text +=
        skipped.id === "walk"
          ? ` After dark we skip the ${skipped.walkMeters} m walk.`
          : ` After dark we rank ${skipped.label} lower because of ${skipped.walkMeters} m on foot.`;
    }
  }
  return text;
}

const SYSTEM = [
  "You explain a transport recommendation for a student travel app in India.",
  "Write 1–2 short sentences in plain English. Use ONLY the facts given; never invent or compute numbers.",
  "Copy every ₹ amount and minute count exactly as written in the facts. Keep 'est.' on estimated fares.",
  "Say why the recommended option wins and why the runner-up lost.",
  "Never claim live traffic, that a route is safe or guaranteed, or that anything is verified. Output only the sentences.",
].join(" ");

/** LLM reason via the shared AI client; null on any failure (caller uses the template). */
export async function llmReason(facts: string[]): Promise<{ text: string; provider: string } | null> {
  if (facts.length === 0) return null;
  try {
    // Dynamic import keeps the server-only AI client out of no-LLM callers (planner, matcher, tests).
    const { generateReason } = await import("@/lib/ai/client");
    return await generateReason({
      feature: "transport-reason",
      system: SYSTEM,
      prompt: `Facts:\n- ${facts.join("\n- ")}\n\nExplain the recommendation.`,
      validate: makeValidator(facts),
    });
  } catch (err) {
    console.warn("[transport] reason LLM unavailable:", (err as Error).message?.slice(0, 120));
    return null;
  }
}
