"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Tiny localStorage-backed state shared across components and tabs.
 * Server render and first paint use `fallback`, so there is no hydration mismatch.
 */
const listeners = new Map<string, Set<() => void>>();
const memo = new Map<string, { raw: string | null; value: unknown }>();
/** Observers of user writes (SessionProvider sends these to the signed-in account). */
const writeObservers = new Set<(key: string, value: unknown) => void>();

export function onStoredWrite(cb: (key: string, value: unknown) => void): () => void {
  writeObservers.add(cb);
  return () => void writeObservers.delete(cb);
}

/** Write a value and notify components, without telling write observers (used when applying server data). */
export function writeStored(key: string, value: unknown, notifyObservers = false) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    memo.set(key, { raw: JSON.stringify(value), value });
  }
  listeners.get(key)?.forEach((l) => l());
  if (notifyObservers) writeObservers.forEach((o) => o(key, value));
}

/** Read the current stored value outside React. */
export function readStored<T>(key: string, fallback: T, guard: (v: unknown) => v is T): T {
  return read(key, fallback, guard);
}

function read<T>(key: string, fallback: T, guard: (v: unknown) => v is T): T {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return fallback;
  }
  const hit = memo.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value: T = fallback;
  if (raw !== null) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (guard(parsed)) value = parsed;
    } catch {
      // ignore corrupt entries
    }
  }
  memo.set(key, { raw, value });
  return value;
}

function subscribe(key: string, cb: () => void) {
  let set = listeners.get(key);
  if (!set) listeners.set(key, (set = new Set()));
  set.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === key) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    set.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useStored<T>(key: string, fallback: T, guard: (v: unknown) => v is T): [T, (next: T | ((prev: T) => T)) => void] {
  const value = useSyncExternalStore(
    (cb) => subscribe(key, cb),
    () => read(key, fallback, guard),
    () => fallback,
  );
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = read(key, fallback, guard);
      const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      // Storage full or blocked: writeStored keeps working in memory for this page.
      writeStored(key, v, true);
    },
    [key, fallback, guard],
  );
  return [value, set];
}

export const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");
export const isString = (v: unknown): v is string => typeof v === "string";
export const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export const isBoolean = (v: unknown): v is boolean => typeof v === "boolean";

const EMPTY: string[] = [];

/** Saved city ids ("kerala/kochi"), most recent last; capped at 40. */
export function useBucket() {
  const [ids, setIds] = useStored<string[]>("sj_bucket", EMPTY, isStringArray);
  const has = useCallback((id: string) => ids.includes(id), [ids]);
  const add = useCallback((id: string) => setIds((p) => (p.includes(id) ? p : [...p, id].slice(-40))), [setIds]);
  const remove = useCallback((id: string) => setIds((p) => p.filter((x) => x !== id)), [setIds]);
  const toggle = useCallback((id: string) => setIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-40))), [setIds]);
  const move = useCallback(
    (from: number, to: number) =>
      setIds((p) => {
        if (from === to || from < 0 || to < 0 || from >= p.length || to >= p.length) return p;
        const next = [...p];
        const [item] = next.splice(from, 1);
        next.splice(to, 0, item);
        return next;
      }),
    [setIds],
  );
  const clear = useCallback(() => setIds([]), [setIds]);
  return { ids, has, add, remove, toggle, move, clear };
}
