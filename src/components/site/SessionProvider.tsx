"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { isNumber, isString, isStringArray, onStoredWrite, readStored, writeStored } from "../explore/useStored";
import { reconcile, type SyncedKey } from "./reconcile";

export interface Me {
  signedIn: boolean;
  options: { accounts: boolean; google: boolean };
  user?: { username: string; displayName: string | null; email: string | null; provider: "google" | null };
  degraded?: boolean;
}

interface SessionValue {
  me: Me | null; // null while loading
  syncing: boolean;
  refresh: () => void;
}

const SessionContext = createContext<SessionValue>({ me: null, syncing: false, refresh: () => undefined });
export const useSession = () => useContext(SessionContext);

type Packing = { checked: string[]; config: Record<string, unknown> };
const isPacking = (v: unknown): v is Packing =>
  typeof v === "object" && v !== null && isStringArray((v as Packing).checked) && typeof (v as Packing).config === "object";

export interface Trip { id: string; q: string; city: string; days: number; totalInr: number; budgetInr: number | null; savedAt: number }
export const isTripList = (v: unknown): v is Trip[] =>
  Array.isArray(v) && v.every((t) => typeof t === "object" && t !== null && typeof (t as Trip).id === "string" && typeof (t as Trip).q === "string" && typeof (t as Trip).savedAt === "number");

/** Browser storage key ↔ account data key, with how to merge a device's data into the account on sign-in. */
export const SYNCED: readonly SyncedKey[] = [
  { local: "sj_bucket", remote: "bucket", guard: isStringArray, fallback: [] as string[], merge: (a: string[], b: string[]) => [...new Set([...a, ...b])].slice(-40) },
  { local: "sj_visited", remote: "visited", guard: isStringArray, fallback: [] as string[], merge: (a: string[], b: string[]) => [...new Set([...a, ...b])].slice(0, 36) },
  { local: "sj_quiz_best", remote: "quizBest", guard: isNumber, fallback: 0, merge: (a: number, b: number) => Math.max(a, b) },
  { local: "sj_home_city", remote: "home", guard: isString, fallback: "", merge: (a: string, b: string) => a || b },
  { local: "sj_packing", remote: "packing", guard: isPacking, fallback: null, merge: (a: Packing | null, b: Packing | null) => a ?? b },
  { local: "sj_trips", remote: "trips", guard: isTripList, fallback: [] as Trip[], merge: (a: Trip[], b: Trip[]) => [...new Map([...b, ...a].map((t) => [t.id, t])).values()].sort((x, y) => y.savedAt - x.savedAt).slice(0, 20) },
];

/** Username whose data this browser holds. Empty while the data here belongs to a guest. */
const OWNER_KEY = "sj_account";
/** Storage keys changed here that the account hasn't received yet. */
const UNSENT_KEY = "sj_unsent";
const PUSH_DELAY_MS = 700;

const anything = (v: unknown): v is unknown => v !== undefined;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const owner = () => readStored(OWNER_KEY, "", isString);
const unsent = () => readStored<string[]>(UNSENT_KEY, [], isStringArray);
const onDevice = (k: SyncedKey) => {
  const v = readStored<unknown>(k.local, k.fallback, anything);
  return k.guard(v) ? v : k.fallback;
};

/** Remove an account's data from this browser, so it isn't left for the next person. The account keeps its copy. */
function forget() {
  SYNCED.forEach((k) => writeStored(k.local, k.fallback));
  writeStored(UNSENT_KEY, []);
  writeStored(OWNER_KEY, "");
}

/** Send one key to the account, if this browser still holds that person's data. A failed send is retried on the next visit. */
async function push(k: SyncedKey, user: string) {
  const value = onDevice(k);
  if (owner() !== user || value === null) return;
  const ok = await fetch("/api/me", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: k.remote, value }) })
    .then((r) => r.ok)
    .catch(() => false);
  if (ok && owner() === user && same(onDevice(k), value)) writeStored(UNSENT_KEY, unsent().filter((x) => x !== k.local));
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [nonce, setNonce] = useState(0);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const username = me?.signedIn ? (me.user?.username ?? null) : null;

  useEffect(() => {
    let alive = true;
    const guest: Me = { signedIn: false, options: { accounts: false, google: false }, degraded: true };
    fetch("/api/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(async (body: (Me & { data?: Record<string, unknown> }) | null) => {
        if (!alive) return;
        const next: Me = body ?? guest;
        setMe(next);
        // Signed out for certain, not just unable to ask.
        if (!next.signedIn && !next.degraded && owner()) forget();
        if (!next.signedIn || !next.user || !body?.data) return;
        const user = next.user.username;
        const data = body.data;
        if (owner() && owner() !== user) forget();
        const firstSignIn = owner() !== user;
        const waiting = unsent();
        const toSend = SYNCED.filter((k) => {
          const device = onDevice(k);
          const kept = reconcile(k, data[k.remote], device, { firstSignIn, unsent: waiting.includes(k.local) });
          if (!same(kept, device)) writeStored(k.local, kept);
          return !same(kept, k.guard(data[k.remote]) ? data[k.remote] : k.fallback);
        });
        writeStored(OWNER_KEY, user);
        writeStored(UNSENT_KEY, toSend.map((k) => k.local));
        setSyncing(true);
        await Promise.all(toSend.map((k) => push(k, user)));
        if (alive) setSyncing(false);
      })
      .catch(() => alive && setMe(guest));
    return () => {
      alive = false;
    };
  }, [nonce]);

  // Send every later change to the account (debounced per key). Until it arrives it is marked unsent, so it isn't lost.
  useEffect(() => {
    const pending = timers.current;
    const off = onStoredWrite((key) => {
      const k = SYNCED.find((x) => x.local === key);
      if (!k || !owner()) return;
      writeStored(UNSENT_KEY, [...new Set([...unsent(), key])]);
      if (!username) return;
      clearTimeout(pending.get(key));
      pending.set(key, setTimeout(() => void push(k, username), PUSH_DELAY_MS));
    });
    return () => {
      off();
      pending.forEach((t) => clearTimeout(t));
    };
  }, [username]);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);
  return <SessionContext.Provider value={{ me, syncing, refresh }}>{children}</SessionContext.Provider>;
}
