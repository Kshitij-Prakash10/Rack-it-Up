import { Preference, SafetyPref } from "@/lib/schemas";
import { isHHMM } from "../format";

/** Initial Move state, including the routing basis from a Plan Compare link. */
export interface MoveInitial {
  from: string;
  to: string;
  at: string;
  partySize: number;
  preference: Preference;
  safety: SafetyPref;
  usePlanRouting: boolean;
}

export const MOVE_DEFAULTS: MoveInitial = {
  from: "blr_airport",
  to: "indiranagar",
  at: "22:00",
  partySize: 1,
  preference: "balanced",
  safety: "high",
  usePlanRouting: false,
};

const ID = /^[a-z0-9_-]{1,64}$/;

/** Parse Move query params. Any missing or bad value falls back to its default. */
export function parseMoveParams(p: Partial<Record<"from" | "to" | "at" | "party" | "pref" | "safety" | "routing", string | undefined>>): MoveInitial {
  const party = p.party !== undefined && /^\d{1,2}$/.test(p.party) ? Number(p.party) : NaN;
  const pref = Preference.safeParse(p.pref);
  const safety = SafetyPref.safeParse(p.safety);
  return {
    from: p.from && ID.test(p.from) ? p.from : MOVE_DEFAULTS.from,
    to: p.to && ID.test(p.to) ? p.to : MOVE_DEFAULTS.to,
    at: isHHMM(p.at) ? p.at : MOVE_DEFAULTS.at,
    partySize: party >= 1 && party <= 6 ? party : MOVE_DEFAULTS.partySize,
    preference: pref.success ? pref.data : MOVE_DEFAULTS.preference,
    safety: safety.success ? safety.data : MOVE_DEFAULTS.safety,
    usePlanRouting: p.routing === "plan",
  };
}
