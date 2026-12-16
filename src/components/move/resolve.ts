import type { City, Preference, SafetyPref } from "@/lib/schemas";

/** The fields of a landmark this module needs (a subset of LandmarkLite). */
export interface PlaceRef {
  id: string;
  kind: string;
  city?: string;
}

/** What the Move form can do with the current city and endpoints. */
export type LegState =
  /** The place list hasn't loaded yet: don't validate or auto-compare. */
  | { kind: "pending" }
  /** No places for this city (the offline list is Bengaluru only). */
  | { kind: "unavailable" }
  /** Ready to compare. Missing endpoints were filled from the city's own places. */
  | { kind: "ok"; from: string; to: string }
  /** At least one endpoint was given but isn't a place in this city. */
  | { kind: "invalid"; from: string; to: string; badFrom: boolean; badTo: boolean };

export function placesIn(list: ReadonlyArray<PlaceRef>, city: City): PlaceRef[] {
  return list.filter((l) => (l.city ?? "bengaluru") === city);
}

/** Default first leg for a city: its airport (or station) to its first stay area, avoiding `avoid`. */
function pick(list: ReadonlyArray<PlaceRef>, avoid: string | null): { from: string | undefined; to: string | undefined } {
  const ok = (l: PlaceRef) => l.id !== avoid;
  const start = list.find((l) => l.kind === "airport" && ok(l)) ?? list.find((l) => l.kind === "station" && ok(l)) ?? list.find(ok);
  const end =
    list.find((l) => l.kind === "hostel_area" && ok(l) && l.id !== start?.id) ?? list.find((l) => ok(l) && l.id !== start?.id);
  return { from: start?.id, to: end?.id };
}

/**
 * Resolve the endpoints for `city`. `null` means "not given" and is filled from the city's places;
 * a given ID that isn't one of the city's places is reported as invalid, never silently replaced.
 * Offline, the Bengaluru list is only the main stops, so unknown Bengaluru IDs are left for the server to check.
 */
export function resolveLeg(args: {
  city: City;
  from: string | null;
  to: string | null;
  all: ReadonlyArray<PlaceRef>;
  loading: boolean;
  offline: boolean;
}): LegState {
  const { city, from, to, all, loading, offline } = args;
  if (loading) return { kind: "pending" };
  const list = placesIn(all, city);
  if (list.length === 0) return { kind: "unavailable" };
  const trustAny = offline && city === "bengaluru";
  const known = (id: string) => trustAny || list.some((l) => l.id === id);

  const badFrom = from !== null && !known(from);
  const badTo = to !== null && !known(to);
  const resolvedFrom = from ?? pick(list, to).from;
  const resolvedTo = to ?? pick(list, from).to;
  if (resolvedFrom === undefined || resolvedTo === undefined) return { kind: "unavailable" };
  if (badFrom || badTo) return { kind: "invalid", from: resolvedFrom, to: resolvedTo, badFrom, badTo };
  return { kind: "ok", from: resolvedFrom, to: resolvedTo };
}

/** The inputs a comparison was submitted with. Results, map, Match and links read only from this. */
export interface MoveSnapshot {
  city: City;
  from: string;
  to: string;
  at: string;
  partySize: number;
  preference: Preference;
  safety: SafetyPref;
}

export function sameSnapshot(a: MoveSnapshot, b: MoveSnapshot): boolean {
  return (
    a.city === b.city &&
    a.from === b.from &&
    a.to === b.to &&
    a.at === b.at &&
    a.partySize === b.partySize &&
    a.preference === b.preference &&
    a.safety === b.safety
  );
}

/** Match works only in Bengaluru, and only for a Bengaluru result. */
export function matchHrefFor(s: MoveSnapshot): string | null {
  if (s.city !== "bengaluru") return null;
  return `/match?from=${encodeURIComponent(s.from)}&to=${encodeURIComponent(s.to)}&at=${encodeURIComponent(s.at)}`;
}

export interface RequestTicket {
  signal: AbortSignal;
  /** True while this is still the latest request and nothing invalidated it. */
  current: () => boolean;
}

/**
 * Latest-request-wins gate. `begin()` aborts and invalidates the previous request;
 * `invalidate()` does the same when inputs change. A late answer, error or finally block
 * from an old request sees `current() === false` and must not touch state.
 */
export function createRequestGate(): { begin: () => RequestTicket; invalidate: () => void } {
  let seq = 0;
  let ctrl: AbortController | null = null;
  const invalidate = () => {
    seq += 1;
    ctrl?.abort();
    ctrl = null;
  };
  return {
    begin() {
      invalidate();
      const mine = seq;
      const c = new AbortController();
      ctrl = c;
      return { signal: c.signal, current: () => seq === mine };
    },
    invalidate,
  };
}
