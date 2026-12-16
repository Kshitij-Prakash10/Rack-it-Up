import type { City } from "@/lib/schemas";

/**
 * One-tap example prompts for the homepage. The prompt text is sent to the
 * planner as-is (the rule-based fallback parses English/Hinglish), so it stays
 * in English; the visible label comes from `t.home.examples.items[id]`.
 * `examples.test.ts` checks each one plans `city` with the fallback planner.
 * Bengaluru is left out on purpose: the prompt box already offers Bengaluru prompts.
 */
export const HOME_EXAMPLES = [
  { id: "mumbai", city: "mumbai", prompt: "Mumbai 2 din ghoomna hai, budget 5000" },
  { id: "hyderabad", city: "hyderabad", prompt: "2 days Hyderabad, food and history, ₹4000" },
  { id: "varanasi", city: "varanasi", prompt: "Varanasi 2 days, ghats, ₹3000" },
] as const satisfies ReadonlyArray<{ id: string; city: City; prompt: string }>;

export function planHref(prompt: string): string {
  return `/plan?q=${encodeURIComponent(prompt)}`;
}
