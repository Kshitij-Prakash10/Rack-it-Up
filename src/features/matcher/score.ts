import type { Companion, MatchUser, Profile } from "@/lib/schemas";
import { minutesApart } from "./time";

export const WEIGHTS = { interests: 0.5, timeOverlap: 0.25, budget: 0.15, style: 0.1 } as const;
/** Neutral value when a side didn't share budget/style. */
const UNKNOWN = 0.5;

const round3 = (x: number) => Math.round(x * 1000) / 1000;
const norm = (xs: string[]) => new Set(xs.map((x) => x.trim().toLowerCase()).filter(Boolean));

export function sharedInterests(a: string[], b: string[]): string[] {
  const sb = norm(b);
  return [...norm(a)].filter((x) => sb.has(x)).sort();
}

export function jaccard(a: string[], b: string[]): number {
  const sa = norm(a);
  const sb = norm(b);
  const union = new Set([...sa, ...sb]).size;
  return union === 0 ? 0 : sharedInterests(a, b).length / union;
}

export function timeOverlap(apart: number, windowMinutes: number): number {
  if (windowMinutes <= 0) return apart === 0 ? 1 : 0;
  return Math.max(0, Math.min(1, 1 - apart / windowMinutes));
}

export function budgetCloseness(a: number | null, b: number | null): number {
  if (a == null || b == null) return UNKNOWN;
  const max = Math.max(a, b);
  return max <= 0 ? 1 : Math.max(0, 1 - Math.abs(a - b) / max);
}

export function styleMatch(a: string | null, b: string | null): number {
  if (a == null || b == null) return UNKNOWN;
  return a === b ? 1 : 0;
}

export interface Scored {
  profile: Profile;
  minutesApart: number;
  score: number;
  components: Companion["components"];
  sharedInterests: string[];
}

/** Pure scoring (ARCHITECTURE §5.2, Jaccard fallback for interests). */
export function scoreCandidate(user: MatchUser, departAt: string, windowMinutes: number, p: Profile): Scored {
  const apart = minutesApart(departAt, p.departAt);
  const components = {
    interests: round3(jaccard(user.interests, p.interests)),
    timeOverlap: round3(timeOverlap(apart, windowMinutes)),
    budget: round3(budgetCloseness(user.dailyBudgetInr, p.dailyBudgetInr)),
    style: round3(styleMatch(user.style, p.style)),
  };
  const score =
    WEIGHTS.interests * components.interests +
    WEIGHTS.timeOverlap * components.timeOverlap +
    WEIGHTS.budget * components.budget +
    WEIGHTS.style * components.style;
  return { profile: p, minutesApart: apart, score: round3(score), components, sharedInterests: sharedInterests(user.interests, p.interests) };
}

/** Highest score first; ties broken by closer departure, then id for determinism. */
export function rankCandidates(scored: Scored[]): Scored[] {
  return [...scored].sort((a, b) => b.score - a.score || a.minutesApart - b.minutesApart || a.profile.id.localeCompare(b.profile.id));
}
