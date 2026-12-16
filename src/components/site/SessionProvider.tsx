"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { isNumber, isString, isStringArray, onStoredWrite, readStored, writeStored } from "../explore/useStored";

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
const SYNCED = [
  { local: "sj_bucket", remote: "bucket", guard: isStringArray, fallback: [] as string[], merge: (a: string[], b: string[]) => [...new Set([...a, ...b])].slice(-40) },
  { local: "sj_visited", remote: "visited", guard: isStringArray, fallback: [] as string[], merge: (a: string[], b: string[]) => [...new Set([...a, ...b])].slice(0, 36) },
  { local: "sj_quiz_best", remote: "quizBest", guard: isNumber, fallback: 0, merge: (a: number, b: number) => Math.max(a, b) },
  { local: "sj_home_city", remote: "home", guard: isString, fallback: "", merge: (a: string, b: string) => a || b },
  { local: "sj_packing", remote: "packing", guard: isPacking, fallback: null, merge: (a: Packing | null, b: Packing | null) => a ?? b },
  { local: "sj_trips", remote: "trips", guard: isTripList, fallback: [] as Trip[], merge: (a: Trip[], b: Trip[]) => [...new Map([...b, ...a].map((t) => [t.id, t])).values()].sort((x, y) => y.savedAt - x.savedAt).slice(0, 20) },
] as const;

async function push(remote: string, value: unknown) {
  await fetch("/api/me", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: remote, value }) }).catch(() => undefined);
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [nonce, setNonce] = useState(0);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    let alive = true;
    fetch("/api/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(async (body: (Me & { data?: Record<string, unknown> }) | null) => {
        if (!alive) return;
        const next: Me = body ?? { signedIn: false, options: { accounts: false, google: false } };
        setMe(next);
        if (!next.signedIn || !body?.data) return;
        // Merge this device's data with the account's, keep both copies equal.
        setSyncing(true);
        const data = body.data;
        await Promise.all(
          SYNCED.map(async (k) => {
            const server = (k.guard as (v: unknown) => boolean)(data[k.remote]) ? data[k.remote] : k.fallback;
            const local = readStored(k.local, k.fallback as never, k.guard as never);
            const merged = (k.merge as (a: unknown, b: unknown) => unknown)(server, local);
            if (JSON.stringify(merged) !== JSON.stringify(local)) writeStored(k.local, merged);
            if (merged !== null && JSON.stringify(merged) !== JSON.stringify(server)) await push(k.remote, merged);
          }),
        );
        if (alive) setSyncing(false);
      })
      .catch(() => alive && setMe({ signedIn: false, options: { accounts: false, google: false }, degraded: true }));
    return () => {
      alive = false;
    };
  }, [nonce]);

  // After sign-in, send every later change to the account (debounced per key).
  useEffect(() => {
    if (!me?.signedIn) return;
    const pending = timers.current;
    const off = onStoredWrite((key, value) => {
      const k = SYNCED.find((x) => x.local === key);
      if (!k) return;
      clearTimeout(pending.get(key));
      pending.set(key, setTimeout(() => void push(k.remote, value), 700));
    });
    return () => {
      off();
      pending.forEach((t) => clearTimeout(t));
    };
  }, [me?.signedIn]);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);
  return <SessionContext.Provider value={{ me, syncing, refresh }}>{children}</SessionContext.Provider>;
}
