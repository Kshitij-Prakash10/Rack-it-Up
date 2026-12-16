import { City, SafetyPref } from "@/lib/schemas";

/**
 * Travel preferences saved on this device (localStorage), not on the account and not sent to the server.
 * Pure helpers: every function takes the storage to use, so tests pass a fake one. Safe to import anywhere.
 */
export const TRAVEL_PREFS_KEY = "sj-travel-prefs";
/** Fired on window after this tab writes or clears the preferences (the "storage" event only reaches other tabs). */
export const TRAVEL_PREFS_EVENT = "sj-travel-prefs-change";

export interface TravelPrefs {
  /** City that Move opens on; null = no default. */
  homeCity: City | null;
  /** "high" = night rules on (no long walks after 21:00); null = no default. */
  nightSafety: SafetyPref | null;
}

export const EMPTY_TRAVEL_PREFS: TravelPrefs = Object.freeze({ homeCity: null, nightSafety: null });

type Reader = Pick<Storage, "getItem">;
type Writer = Pick<Storage, "setItem" | "removeItem">;

/** The device's localStorage, or null when there is none (server, privacy mode that throws on access). */
export function deviceStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Parse a stored value. Anything missing, corrupted or out of range becomes "no default", field by field. */
export function parseTravelPrefs(raw: string | null | undefined): TravelPrefs {
  if (!raw) return EMPTY_TRAVEL_PREFS;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return EMPTY_TRAVEL_PREFS;
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return EMPTY_TRAVEL_PREFS;
  const v = value as Record<string, unknown>;
  const city = City.safeParse(v.homeCity);
  const safety = SafetyPref.safeParse(v.nightSafety);
  return { homeCity: city.success ? city.data : null, nightSafety: safety.success ? safety.data : null };
}

/** The raw stored string, or null if missing or storage is unavailable. */
export function readRawTravelPrefs(storage: Reader | null = deviceStorage()): string | null {
  try {
    return storage?.getItem(TRAVEL_PREFS_KEY) ?? null;
  } catch {
    return null;
  }
}

/** Read helper for other screens (Move, Plan): the saved preferences, or EMPTY_TRAVEL_PREFS. Never throws. */
export function readTravelPrefs(storage: Reader | null = deviceStorage()): TravelPrefs {
  return parseTravelPrefs(readRawTravelPrefs(storage));
}

/** Save the preferences (all-null clears the key). Returns false if storage is unavailable or full. */
export function writeTravelPrefs(prefs: TravelPrefs, storage: Writer | null = deviceStorage()): boolean {
  if (!storage) return false;
  const clean = parseTravelPrefs(JSON.stringify(prefs));
  try {
    if (clean.homeCity === null && clean.nightSafety === null) storage.removeItem(TRAVEL_PREFS_KEY);
    else storage.setItem(TRAVEL_PREFS_KEY, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}

/** Forget the preferences. Returns false if storage is unavailable. */
export function clearTravelPrefs(storage: Writer | null = deviceStorage()): boolean {
  return writeTravelPrefs(EMPTY_TRAVEL_PREFS, storage);
}

export interface Leg {
  from: string;
  to: string;
}

/** Same choice Move makes when the city changes: airport (else station, else first) to a hostel area (else the next place). */
export function pickDefaultLeg(list: ReadonlyArray<{ id: string; kind: string }>): Leg | null {
  const start = list.find((l) => l.kind === "airport") ?? list.find((l) => l.kind === "station") ?? list[0];
  const end = list.find((l) => l.kind === "hostel_area" && l.id !== start?.id) ?? list.find((l) => l.id !== start?.id);
  return start && end ? { from: start.id, to: end.id } : null;
}

/**
 * A /move link that opens with the saved defaults, using the query params Move already reads
 * (city, from, to, safety). A home city without a known leg is left out so Move never gets a mismatched pair.
 */
export function moveHrefFor(prefs: TravelPrefs, legs: Partial<Record<City, Leg>>): string {
  const q = new URLSearchParams();
  const leg = prefs.homeCity ? legs[prefs.homeCity] : undefined;
  if (prefs.homeCity && leg) {
    q.set("city", prefs.homeCity);
    q.set("from", leg.from);
    q.set("to", leg.to);
  }
  if (prefs.nightSafety) q.set("safety", prefs.nightSafety);
  const s = q.toString();
  return s ? `/move?${s}` : "/move";
}
