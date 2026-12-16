import { Preference, SafetyPref, type Constraints } from "@/lib/schemas";
import { normalizeQuery } from "./handoff/store";

/** The details a user can change on the Plan page. A shared link carries them, so edits survive the trip. */
export type SharedEdits = Partial<Pick<Constraints, "days" | "budgetInr" | "partySize" | "preference" | "safety">>;

export interface SharedTrip {
  edits: SharedEdits;
  /** Budget slider position, when it was moved away from the original budget. */
  newBudget: number | null;
}

/** WhatsApp encodes the link a second time, so a long prompt in an Indian script could outgrow the URL limit. */
const MAX_LINK_CHARS = 2000;

/**
 * Link that rebuilds this trip: the prompt, the edited details and the slider budget.
 * They go after the `#`, which browsers never send, so the request stays out of server
 * and CDN logs (see handoff/store.ts). /plan clears them from the address bar.
 */
export function planLink(
  origin: string,
  query: string,
  c: Pick<Constraints, "days" | "budgetInr" | "partySize" | "preference" | "safety">,
  newBudget: number | null,
): string {
  const params: Array<[string, string]> = [
    ["q", normalizeQuery(query)],
    ["days", String(c.days)],
    ["budget", c.budgetInr === null ? "none" : String(c.budgetInr)],
    ["party", String(c.partySize)],
    ["pref", c.preference],
    ["safety", c.safety],
  ];
  if (newBudget !== null) params.push(["newBudget", String(newBudget)]);
  const link = `${origin}/plan#${params.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&")}`;
  return link.length <= MAX_LINK_CHARS ? link : `${origin}/home`;
}

const intIn = (v: string | undefined, min: number, max: number): number | null => {
  if (v === undefined || !/^\d{1,7}$/.test(v)) return null;
  const n = Number(v);
  return n >= min && n <= max ? n : null;
};

/** Read a shared link's `#` part (without the `#`); null when it isn't a shared trip. */
export function readSharedHash(hash: unknown): { query: string; trip: SharedTrip } | null {
  if (typeof hash !== "string") return null;
  const p = Object.fromEntries(new URLSearchParams(hash));
  const query = normalizeQuery(p.q ?? "");
  return query ? { query, trip: parseSharedTrip(p) } : null;
}

/** Read the shared details. Missing or bad values are ignored, leaving what the prompt says. */
export function parseSharedTrip(
  p: Partial<Record<"days" | "budget" | "party" | "pref" | "safety" | "newBudget", string | undefined>>,
): SharedTrip {
  const edits: SharedEdits = {};
  const days = intIn(p.days, 1, 7);
  if (days !== null) edits.days = days;
  const budget = intIn(p.budget, 0, 9_999_999);
  if (p.budget === "none") edits.budgetInr = null;
  else if (budget !== null) edits.budgetInr = budget;
  const party = intIn(p.party, 1, 6);
  if (party !== null) edits.partySize = party;
  const pref = Preference.safeParse(p.pref);
  if (pref.success) edits.preference = pref.data;
  const safety = SafetyPref.safeParse(p.safety);
  if (safety.success) edits.safety = safety.data;
  return { edits, newBudget: intIn(p.newBudget, 1, 9_999_999) };
}
