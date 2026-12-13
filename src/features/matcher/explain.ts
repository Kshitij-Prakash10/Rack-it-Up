import { generateReason } from "@/lib/ai/client";
import type { Companion, TravelStyle } from "@/lib/schemas";

/** Only non-identifying facts ever reach the LLM — never names, colleges or IDs. */
export interface WhyFacts {
  sharedInterests: string[];
  userBudgetBand: BudgetBand | null;
  companionBudgetBand: BudgetBand | null;
  userStyle: TravelStyle | null;
  companionStyle: TravelStyle | null;
  minutesApart: number;
}

export type BudgetBand = "shoestring" | "mid-range" | "comfortable";

export function budgetBand(dailyBudgetInr: number | null): BudgetBand | null {
  if (dailyBudgetInr == null) return null;
  if (dailyBudgetInr < 1000) return "shoestring";
  if (dailyBudgetInr <= 2000) return "mid-range";
  return "comfortable";
}

function list(xs: string[]): string {
  if (xs.length <= 1) return xs[0] ?? "";
  return `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}

export function templateWhy(f: WhyFacts): string {
  const parts: string[] = [];
  if (f.sharedInterests.length) parts.push(`you both enjoy ${list(f.sharedInterests.slice(0, 3))}`);
  if (f.userBudgetBand && f.userBudgetBand === f.companionBudgetBand) parts.push(`share a ${f.userBudgetBand} budget`);
  if (f.userStyle && f.userStyle === f.companionStyle) parts.push(`travel ${f.userStyle}-style`);
  const when = f.minutesApart === 0 ? "leave at the same time" : `leave ${f.minutesApart} min apart`;
  const body = parts.length ? `${list(parts)}, and ${when}` : `you're on the same route and ${when}`;
  return body.charAt(0).toUpperCase() + body.slice(1) + ".";
}

const SYSTEM =
  "You write one short, friendly sentence (max 30 words) telling a traveller why a fellow student is a good companion for a shared ride. " +
  "Use ONLY the facts given. Do not invent names, places, numbers, or safety claims. Do not say 'safe' or 'verified'. Output the sentence only.";

/** Accepts LLM text only if every number in it appears in the facts and no unsafe claims are made. */
export function validWhy(text: string, f: WhyFacts): boolean {
  if (/\b(safe|safety|verified|guarantee)/i.test(text)) return false;
  const nums = text.match(/\d+/g) ?? [];
  return nums.every((n) => Number(n) === f.minutesApart);
}

export async function explain(f: WhyFacts): Promise<Pick<Companion, "why" | "whySource">> {
  const prompt = [
    `Shared interests: ${f.sharedInterests.join(", ") || "none"}`,
    `Traveller budget: ${f.userBudgetBand ?? "unknown"}; companion budget: ${f.companionBudgetBand ?? "unknown"}`,
    `Traveller style: ${f.userStyle ?? "unknown"}; companion style: ${f.companionStyle ?? "unknown"}`,
    `Departure times are ${f.minutesApart} minutes apart, same route.`,
  ].join("\n");
  try {
    const res = await generateReason({ feature: "matcher.why", system: SYSTEM, prompt, validate: (t) => validWhy(t, f) });
    if (res) return { why: res.text, whySource: "llm" };
  } catch {
    // fall through to template
  }
  return { why: templateWhy(f), whySource: "template" };
}
