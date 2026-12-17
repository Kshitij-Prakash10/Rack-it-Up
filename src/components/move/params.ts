import { City, Preference, SafetyPref } from "@/lib/schemas";
import { isHHMM } from "../format";

/** Initial Move state, read from the Plan "Compare" link (city, from, to, at, party, pref, safety). */
export interface MoveInitial {
  city: City;
  toCity: City;
  /** The link named a city we don't support, so `city` fell back to Bengaluru. */
  cityInvalid: boolean;
  /** `null` = not given (or malformed): filled from the selected city's own places once they load. */
  from: string | null;
  to: string | null;
  at: string;
  partySize: number;
  preference: Preference;
  safety: SafetyPref;
}

export const MOVE_DEFAULTS: MoveInitial = {
  city: "bengaluru",
  toCity: "bengaluru",
  cityInvalid: false,
  from: null,
  to: null,
  at: "22:00",
  partySize: 1,
  preference: "balanced",
  safety: "high",
};

const ID = /^[a-z0-9_-]{1,64}$/;

/** Parse Move query params. Any missing or bad value falls back to its default; endpoints are never defaulted to another city's IDs. */
export function parseMoveParams(p: Partial<Record<"city" | "fromCity" | "toCity" | "from" | "to" | "at" | "party" | "pref" | "safety", string | undefined>>): MoveInitial {
  const party = p.party !== undefined && /^\d{1,2}$/.test(p.party) ? Number(p.party) : NaN;
  const pref = Preference.safeParse(p.pref);
  const safety = SafetyPref.safeParse(p.safety);
  const origin = p.fromCity ?? p.city;
  const city = City.safeParse(origin);
  const destination = City.safeParse(p.toCity);
  const fromCity = city.success ? city.data : MOVE_DEFAULTS.city;
  return {
    city: fromCity,
    toCity: destination.success ? destination.data : fromCity,
    cityInvalid: Boolean((origin && !city.success) || (p.toCity && !destination.success)),
    from: p.from && ID.test(p.from) ? p.from : MOVE_DEFAULTS.from,
    to: p.to && ID.test(p.to) ? p.to : MOVE_DEFAULTS.to,
    at: isHHMM(p.at) ? p.at : MOVE_DEFAULTS.at,
    partySize: party >= 1 && party <= 6 ? party : MOVE_DEFAULTS.partySize,
    preference: pref.success ? pref.data : MOVE_DEFAULTS.preference,
    safety: safety.success ? safety.data : MOVE_DEFAULTS.safety,
  };
}

/**
 * The city pair after one picker changes. On a same-city trip, changing the origin moves the
 * destination with it, so switching city keeps local ride comparisons; changing the destination
 * starts an intercity trip.
 */
export function nextCityPair(from: City, to: City, change: { from: City } | { to: City }): [City, City] {
  if ("to" in change) return [from, change.to];
  return [change.from, from === to ? change.from : to];
}
