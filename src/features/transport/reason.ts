import type { TransportOption } from "@/lib/schemas";
import { compareTo, formatCost, inr, topTwo, walkKm, type FactsContext } from "./facts";
import { costMid } from "./scorer";

/** Grounded 1–2 sentence reason: LLM from facts only (validated) → template fallback. */

/** Numbers in a string, commas stripped ("₹1,290" → "1290", "1.5x" → "1.5"). */
export function numbersIn(text: string): string[] {
  return (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => String(Number(n.replace(/,/g, ""))));
}

const BANNED = /live traffic|guaranteed|\bsaf(e|est|ety)\b|verified|ondc|first ever/i;

const AMOUNT = String.raw`\d+(?:,\d{2,3})*(?:\.\d+)?`;
const UNIT_NUMBER = new RegExp(String.raw`₹\s*${AMOUNT}(?:\s*[–—-]\s*₹?\s*${AMOUNT})?|\b${AMOUNT}(?:\s*[–—-]\s*${AMOUNT})?\s*(?:min|minutes?)\b`, "gi");
const MODE_NAMES = /\b(?:airport bus(?: \+ (?:auto|walk))?|bus(?: \+ walk)?|cab(?: \(app\))?|auto(?: \(meter(?:, est\.)?\))?|metro(?: \+ (?:auto|walk))*|walk)(?!\w)/gi;

function modeName(label: string): string {
  return label.toLowerCase().split(/ \+ | \(/, 1)[0];
}

function quantities(text: string) {
  return Array.from(text.matchAll(UNIT_NUMBER), (match) => {
    const [token] = match;
    const following = text.slice(match.index + token.length);
    const unit = token.startsWith("₹") ? "rupees" : "minutes";
    let comparison = following.match(/^\s+(faster|slower|longer|more|cheaper|less)\b/i)?.[1].toLowerCase();
    if (comparison === "less") comparison = unit === "rupees" ? "cheaper" : "faster";
    if (comparison === "longer" || (comparison === "more" && unit === "minutes")) comparison = "slower";
    return {
      unit,
      values: numbersIn(token),
      index: match.index,
      comparison,
    };
  });
}

/** Check prices and durations against the named option and keep comparative values separate. */
export function makeValidator(facts: string[]): (text: string) => boolean {
  const allowed = new Set(numbersIn(facts.join("\n")));
  const pricedModes = new Map<string, ReturnType<typeof quantities>>();
  for (const fact of facts) {
    const fare = fact.match(/^(?:recommended|option \d+): (.+?), (₹.*)$/);
    if (fare) pricedModes.set(modeName(fare[1]), quantities(fare[2]));
  }
  const runnerFact = facts.find((fact) => fact.startsWith("runner-up:"));
  const [runnerLabel = "", bestLabel = ""] = runnerFact?.match(MODE_NAMES) ?? [];
  const comparison = quantities(runnerFact ?? "");

  return (text) => {
    if (BANNED.test(text) || numbersIn(text).some((n) => !allowed.has(n))) return false;
    return text.split(/(?<=[.!?])\s+(?=[A-Z])/).every((sentence) => {
      const claims = quantities(sentence);
      if (claims.length === 0) return true;
      const modes = Array.from(sentence.matchAll(MODE_NAMES));
      const [subject, comparator] = modes;
      if (!subject || modes.length > 2) return false;
      const subjectName = modeName(subject[0]);
      const isRunner = subjectName === modeName(runnerLabel);
      if (comparator && (!isRunner || modeName(comparator[0]) !== modeName(bestLabel)
        || !/\bthan\s+(?:the\s+)?$/i.test(sentence.slice(0, comparator.index))
        || claims.some((claim) => claim.index > comparator.index || !claim.comparison))) {
        return false;
      }
      return claims.every((claim) => {
        const supported = claim.comparison && isRunner
          ? comparison
          : pricedModes.get(subjectName) ?? [];
        return supported.some((fact) => fact.unit === claim.unit && fact.comparison === claim.comparison
          && claim.values.every((value) => fact.values.includes(value)));
      });
    });
  };
}

function trait(best: TransportOption, pool: TransportOption[], ctx: FactsContext): string {
  const cheapest = pool.every((o) => costMid(best) <= costMid(o));
  const fastest = pool.every((o) => best.minutes <= o.minutes);
  const greenest = pool.every((o) => best.co2g <= o.co2g);
  switch (ctx.preference) {
    case "safest": return ctx.night ? "ranks best on the night rules" : "ranks first with less walking prioritised";
    case "greenest": return greenest ? "has the lowest CO2" : "ranks first with CO2 prioritised";
    case "cheapest": return cheapest ? "is the cheapest option" : "ranks first with cost prioritised";
    case "fastest": return fastest ? "is the fastest option" : "ranks first with time prioritised";
    case "balanced":
      if (cheapest && fastest) return "is both the cheapest and the fastest option";
      if (cheapest) return "is the cheapest option";
      if (fastest) return "is the fastest option";
      if (greenest) return "has the lowest CO2";
      return "offers the best balance of cost, time and comfort";
  }
}

function whyRunnerLost(best: TransportOption, runner: TransportOption): string {
  const { deltaMin, deltaInr } = compareTo(best, runner);
  const faster = deltaMin < 0;
  const pricier = deltaInr > 0;
  if (faster && pricier) return `${runner.label} is ${-deltaMin} min faster but costs about ${inr(deltaInr)} more.`;
  if (!faster && !pricier && deltaInr < 0) {
    return deltaMin > 0
      ? `${runner.label} costs about ${inr(-deltaInr)} less but takes ${deltaMin} min longer.`
      : `${runner.label} costs about ${inr(-deltaInr)} less for a similar time.`;
  }
  if (faster && !pricier) {
    if (runner.penalties.nightWalk > 0) return `${runner.label} involves ${walkKm(runner)} of walking after dark.`;
    if (runner.penalties.nightBus > 0) return `${runner.label} has a longer estimated wait at this hour.`;
    if (runner.penalties.rain > 0) return `${runner.label} is more exposed to rain.`;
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
  let text = `${best.label} ${trait(best, pool.length ? pool : [best], ctx)}: ${cost}, ${best.minutes} min.`;
  if (runner) text += ` ${whyRunnerLost(best, runner)}`;
  if (ctx.night) {
    const walk = pool.find((o) => o.id === "walk" && o.penalties.nightWalk > 0 && o.id !== best.id && o.id !== runner?.id);
    if (walk && best.penalties.nightWalk === 0) {
      text += ` After dark we rank the ${walkKm(walk)} walk lower.`;
    }
  }
  return text;
}

const SYSTEM = [
  "You explain a transport recommendation for a student travel app in India.",
  "Write 1–2 short sentences in plain English. Use ONLY the facts given; never invent or compute numbers.",
  "Copy every ₹ amount and minute count exactly as written in the facts. Keep 'est.' on estimated fares.",
  "Write exactly two sentences.",
  "Sentence 1: why the recommended option wins. Name it and use only numbers from the 'recommended:' fact; mention no other option.",
  "Sentence 2: why the runner-up lost. Restate the 'runner-up:' fact, starting with the runner-up's name and ending with 'than <recommended option>', keeping its numbers and the words faster, slower, more or cheaper exactly as given. Add a short reason with no numbers if useful.",
  "If there is no 'runner-up:' fact, write only sentence 1.",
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
