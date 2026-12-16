import type { City } from "@/lib/schemas";
import type { Split } from "@/lib/schemas";
import { isHHMM } from "../format";

/** Match runs only on the Bengaluru seed (fictional profiles exist only there). */
export const MATCH_CITY = "bengaluru" as const;

export const MATCH_DEFAULTS = { from: "blr_airport", to: "indiranagar", at: "22:00" } as const;

const ID = /^[a-z0-9_-]{1,64}$/;

export type MatchParams = Partial<Record<"city" | "from" | "to" | "at", string>>;

export type MatchEntry =
  | { ok: true; initial: { from: string; to: string; at: string } }
  | { ok: false; reason: "city" | "malformed"; moveHref: string };

export interface MatchLookups {
  /** Is this a Bengaluru landmark ID? */
  inBengaluru: (id: string) => boolean;
  /** Which other seeded city owns this landmark ID, if any. */
  cityOf: (id: string) => City | undefined;
  /** Is this a supported city slug? */
  isCity: (v: string) => v is City;
}

/**
 * Decide whether a /match link can run. Missing params fall back to the Bengaluru demo leg;
 * a present-but-bad value (another city, a non-Bengaluru landmark, a malformed ID or time)
 * yields the honest "unavailable" state with a link back to Move, never a wrong-city match.
 */
export function parseMatchParams(p: MatchParams, look: MatchLookups): MatchEntry {
  const city = p.city?.trim().toLowerCase();
  const otherCity = (city && city !== MATCH_CITY && look.isCity(city) ? city : undefined)
    ?? [p.from, p.to].map((id) => (id && ID.test(id) && !look.inBengaluru(id) ? look.cityOf(id) : undefined)).find((c) => c && c !== MATCH_CITY);

  if (otherCity) {
    return { ok: false, reason: "city", moveHref: moveHref(otherCity, p) };
  }
  const badId = (id: string | undefined) => id !== undefined && (!ID.test(id) || !look.inBengaluru(id));
  const badCity = city !== undefined && city !== MATCH_CITY;
  const badTime = p.at !== undefined && !isHHMM(p.at);
  if (badCity || badId(p.from) || badId(p.to) || badTime) {
    return { ok: false, reason: "malformed", moveHref: "/move" };
  }
  return {
    ok: true,
    initial: { from: p.from ?? MATCH_DEFAULTS.from, to: p.to ?? MATCH_DEFAULTS.to, at: p.at ?? MATCH_DEFAULTS.at },
  };
}

/** Back to Move for the same city; keep the leg and time only when they are well-formed. */
function moveHref(city: City, p: MatchParams): string {
  const q = new URLSearchParams({ city });
  if (p.from && ID.test(p.from)) q.set("from", p.from);
  if (p.to && ID.test(p.to)) q.set("to", p.to);
  if (isHHMM(p.at)) q.set("at", p.at);
  return `/move?${q.toString()}`;
}

/**
 * Saving per head versus the matcher's best solo estimate, from the API's own integers only
 * (no fare is recomputed here). Null unless the matcher itself says splitting is cheaper.
 */
export function savingRange(s: Split): { minInr: number; maxInr: number } | null {
  if (!s.cheaperThanSolo) return null;
  return { minInr: s.bestSoloInr - s.perHeadMaxInr, maxInr: s.bestSoloInr - s.perHeadMinInr };
}
