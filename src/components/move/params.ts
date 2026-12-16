import { City, Preference, SafetyPref } from "@/lib/schemas";
import { isHHMM } from "../format";

/** Initial Move state, read from the Plan "Compare" link (city, from, to, at, party, pref, safety). */
export interface MoveInitial {
  city: City;
  from: string;
  to: string;
  at: string;
  partySize: number;
  preference: Preference;
  safety: SafetyPref;
}

/** A sensible first leg per seeded city: arrival point → the place most visitors head to first. */
export const CITY_DEFAULT_LEG: Record<City, { from: string; to: string }> = {
  bengaluru: { from: "blr_airport", to: "indiranagar" },
  delhi: { from: "del_airport", to: "del_connaught" },
  mumbai: { from: "bom_airport", to: "bom_gateway" },
  hyderabad: { from: "hyd_airport", to: "hyd_charminar" },
  chennai: { from: "maa_airport", to: "maa_marina" },
  kolkata: { from: "ccu_airport", to: "ccu_victoria" },
  jaipur: { from: "jai_airport", to: "jai_hawa_mahal" },
  agra: { from: "agr_cantt", to: "agr_taj" },
  varanasi: { from: "vns_junction", to: "vns_dashashwamedh" },
  goa: { from: "goi_airport", to: "goi_panaji" },
  mysuru: { from: "mys_station", to: "mys_palace" },
};

export const MOVE_DEFAULTS: MoveInitial = {
  city: "bengaluru",
  from: "blr_airport",
  to: "indiranagar",
  at: "22:00",
  partySize: 1,
  preference: "balanced",
  safety: "high",
};

const ID = /^[a-z0-9_-]{1,64}$/;

type MoveParams = Partial<Record<"city" | "from" | "to" | "at" | "party" | "pref" | "safety", string | undefined>>;

/**
 * Parse Move query params. Any missing or bad value falls back to its default.
 * `cityOf` (server-side seed lookup) infers the city from a landmark ID when the link has no `city`,
 * and endpoints that don't belong to the chosen city fall back to that city's default leg.
 */
export function parseMoveParams(p: MoveParams, cityOf?: (landmarkId: string) => City | null): MoveInitial {
  const party = p.party !== undefined && /^\d{1,2}$/.test(p.party) ? Number(p.party) : NaN;
  const pref = Preference.safeParse(p.pref);
  const safety = SafetyPref.safeParse(p.safety);
  const named = City.safeParse(p.city);
  const from = p.from && ID.test(p.from) ? p.from : null;
  const to = p.to && ID.test(p.to) ? p.to : null;
  const city: City = named.success ? named.data : (from && cityOf?.(from)) || MOVE_DEFAULTS.city;
  const leg = CITY_DEFAULT_LEG[city];
  const fits = (id: string | null) => id !== null && (!cityOf || cityOf(id) === city);
  const bothFit = fits(from) && fits(to);
  return {
    city,
    from: bothFit ? from! : leg.from,
    to: bothFit ? to! : leg.to,
    at: isHHMM(p.at) ? p.at : MOVE_DEFAULTS.at,
    partySize: party >= 1 && party <= 6 ? party : MOVE_DEFAULTS.partySize,
    preference: pref.success ? pref.data : MOVE_DEFAULTS.preference,
    safety: safety.success ? safety.data : MOVE_DEFAULTS.safety,
  };
}
