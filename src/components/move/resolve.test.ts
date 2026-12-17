import { describe, expect, it } from "vitest";
import { City } from "@/lib/schemas";
import { getLandmarks } from "@/lib/seed/load";
import { MOVE_DEFAULTS, parseMoveParams } from "./params";
import { createRequestGate, matchHrefFor, placesIn, resolveLeg, sameSnapshot, type MoveSnapshot, type PlaceRef } from "./resolve";

// Same shape as /api/landmarks?city=all.
const ALL: PlaceRef[] = City.options.flatMap((city) => getLandmarks(city).map(({ id, kind }) => ({ id, kind, city })));
// Offline fallback in components/landmarks.ts: Bengaluru hero stops, no city field, kind "area".
const OFFLINE: PlaceRef[] = ["blr_airport", "indiranagar", "mg_road", "majestic"].map((id) => ({ id, kind: "area" }));

const resolve = (q: Record<string, string>, opts: { all?: PlaceRef[]; offline?: boolean; loading?: boolean } = {}) => {
  const p = parseMoveParams(q);
  return resolveLeg({ city: p.city, from: p.from, to: p.to, all: opts.all ?? ALL, loading: opts.loading ?? false, offline: opts.offline ?? false });
};

describe("resolveLeg", () => {
  it("fills a city-only link from that city's own places, not Bengaluru IDs", () => {
    const leg = resolve({ city: "mysuru" });
    expect(leg.kind).toBe("ok");
    if (leg.kind !== "ok") return;
    const mysuru = placesIn(ALL, "mysuru").map((l) => l.id);
    expect(mysuru).toContain(leg.from);
    expect(mysuru).toContain(leg.to);
    expect(leg.from).not.toBe(leg.to);
    expect(leg.from).toBe("mys_airport");
  });

  it("keeps the Bengaluru default for a bare link", () => {
    expect(resolve({})).toEqual({ kind: "ok", from: "blr_airport", to: "indiranagar" });
  });

  it("accepts a valid Pune link as given", () => {
    expect(resolve({ city: "pune", from: "pnq_station", to: "pnq_shaniwar_wada" })).toEqual({ kind: "ok", from: "pnq_station", to: "pnq_shaniwar_wada" });
  });

  it("fills only the missing endpoint and avoids the given one", () => {
    const leg = resolve({ city: "pune", from: "pnq_airport" });
    expect(leg.kind).toBe("ok");
    if (leg.kind === "ok") {
      expect(leg.from).toBe("pnq_airport");
      expect(leg.to).not.toBe("pnq_airport");
      expect(placesIn(ALL, "pune").some((l) => l.id === leg.to)).toBe(true);
    }
  });

  it("flags foreign and mixed IDs instead of silently replacing them", () => {
    expect(resolve({ city: "pune", from: "blr_airport", to: "indiranagar" })).toEqual({ kind: "invalid", from: "blr_airport", to: "indiranagar", badFrom: true, badTo: true });
    expect(resolve({ city: "pune", from: "pnq_station", to: "indiranagar" })).toEqual({ kind: "invalid", from: "pnq_station", to: "indiranagar", badFrom: false, badTo: true });
    expect(resolve({ city: "bengaluru", from: "nope_place", to: "indiranagar" })).toMatchObject({ kind: "invalid", badFrom: true, badTo: false });
  });

  it("falls back to Bengaluru for an invalid city, and still checks the IDs against it", () => {
    expect(parseMoveParams({ city: "atlantis" })).toMatchObject({ city: "bengaluru", cityInvalid: true });
    expect(parseMoveParams({ city: "pune" }).cityInvalid).toBe(false);
    expect(parseMoveParams({}).cityInvalid).toBe(false);
    expect(resolve({ city: "atlantis", from: "pnq_station", to: "pnq_airport" })).toMatchObject({ kind: "invalid", badFrom: true, badTo: true });
  });

  it("waits for the place list before validating", () => {
    expect(resolve({ city: "pune", from: "blr_airport" }, { loading: true })).toEqual({ kind: "pending" });
  });

  it("is honest offline: other cities are unavailable, Bengaluru IDs are left for the server", () => {
    expect(resolve({ city: "mysuru" }, { all: OFFLINE, offline: true })).toEqual({ kind: "unavailable" });
    expect(resolve({}, { all: OFFLINE, offline: true })).toEqual({ kind: "ok", from: "blr_airport", to: "indiranagar" });
    expect(resolve({ from: "whitefield", to: "mg_road" }, { all: OFFLINE, offline: true })).toEqual({ kind: "ok", from: "whitefield", to: "mg_road" });
  });
});

describe("snapshot helpers", () => {
  const snap: MoveSnapshot = { city: "bengaluru", from: "blr_airport", to: "indiranagar", at: "22:00", partySize: 2, preference: "cheapest", safety: "high" };

  it("shows Match only for a Bengaluru result, built from the snapshot", () => {
    expect(matchHrefFor(snap)).toBe("/match?from=blr_airport&to=indiranagar&at=22%3A00");
    expect(matchHrefFor({ ...snap, city: "pune", from: "pnq_station", to: "pnq_airport" })).toBeNull();
  });

  it("detects any changed input", () => {
    expect(sameSnapshot(snap, { ...snap })).toBe(true);
    for (const change of [{ city: "pune" as const }, { from: "x" }, { to: "y" }, { at: "09:00" }, { partySize: 3 }, { preference: "fastest" as const }, { safety: "standard" as const }]) {
      expect(sameSnapshot(snap, { ...snap, ...change })).toBe(false);
    }
  });
});

describe("Plan Compare link handoff", () => {
  it("keeps city, time, party, safety and preference", () => {
    expect(parseMoveParams({ city: "pune", from: "pnq_station", to: "pnq_airport", at: "06:15", party: "4", pref: "greenest", safety: "standard" })).toEqual({
      ...MOVE_DEFAULTS,
      city: "pune",
      toCity: "pune",
      from: "pnq_station",
      to: "pnq_airport",
      at: "06:15",
      partySize: 4,
      preference: "greenest",
      safety: "standard",
    });
  });
});

/** Mimics MoveView.compare: the answer, error and finally only apply while the ticket is current. */
function runner() {
  const gate = createRequestGate();
  const state = { data: null as string | null, error: null as string | null, loading: false };
  const run = async (work: (signal: AbortSignal) => Promise<string>) => {
    const ticket = gate.begin();
    state.loading = true;
    state.error = null;
    try {
      const v = await work(ticket.signal);
      if (!ticket.current()) return;
      state.data = v;
    } catch (e) {
      if (!ticket.current()) return;
      state.data = null;
      state.error = (e as Error).message;
    } finally {
      if (ticket.current()) state.loading = false;
    }
  };
  return { gate, state, run };
}

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: Error) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("createRequestGate", () => {
  it("slow A, fast B, late A: B wins and A's late answer is dropped", async () => {
    const { state, run } = runner();
    const a = deferred<string>();
    let aSignal: AbortSignal | null = null;
    const pA = run((s) => ((aSignal = s), a.promise));
    const pB = run(async () => "B");
    await pB;
    expect(state).toEqual({ data: "B", error: null, loading: false });
    expect(aSignal!.aborted).toBe(true);
    a.resolve("A");
    await pA;
    expect(state).toEqual({ data: "B", error: null, loading: false });
  });

  it("failed B clears A's result and A's late answer can't bring it back", async () => {
    const { state, run } = runner();
    await run(async () => "A0");
    const a = deferred<string>();
    const pA = run(() => a.promise);
    await run(async () => {
      throw new Error("B failed");
    });
    expect(state).toEqual({ data: null, error: "B failed", loading: false });
    a.resolve("A");
    await pA;
    expect(state).toEqual({ data: null, error: "B failed", loading: false });
  });

  it("an input change invalidates the in-flight request, including its error and finally", async () => {
    const { gate, state, run } = runner();
    const a = deferred<string>();
    const pA = run(() => a.promise);
    gate.invalidate();
    state.loading = true; // stands in for a newer request that is still loading
    a.reject(new Error("late A error"));
    await pA;
    expect(state.error).toBeNull();
    expect(state.loading).toBe(true);
  });

  it("rapid preference changes: only the last answer lands", async () => {
    const { state, run } = runner();
    const pending = ["balanced", "cheapest", "fastest", "greenest"].map(() => deferred<string>());
    const runs = pending.map((d) => run(() => d.promise));
    // Resolve out of order, last request first.
    pending[3].resolve("greenest");
    pending[0].resolve("balanced");
    pending[2].resolve("fastest");
    pending[1].resolve("cheapest");
    await Promise.all(runs);
    expect(state).toEqual({ data: "greenest", error: null, loading: false });
  });
});
