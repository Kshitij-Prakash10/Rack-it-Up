/**
 * Hand a trip request from the landing prompt to /plan without putting it in the URL.
 *
 * The landing page stashes the text under a one-time random token and navigates to
 * `/plan?h=<token>`. /plan takes (reads and deletes) the stash, then cleans the address
 * bar to plain `/plan`. The text lives in, in order:
 *  1. a module-level Map — survives client-side navigation even when storage is blocked;
 *  2. sessionStorage — survives a full page load (e.g. a hard navigation), same tab only;
 *  3. after /plan reads it, the history entry's own state (never the URL), so refresh and
 *     back/forward to that entry plan the same request again, as the old `?q=` links did.
 *
 * Pure apart from the injected storage; no network, no logging of the text.
 */

export const MAX_QUERY_LENGTH = 500;
export const HANDOFF_PARAM = "h";
export const LEGACY_PARAM = "q";
export const STORAGE_PREFIX = "sj.plan.handoff.";
/** Key inside `history.state` that remembers the request for refresh / back-forward. */
export const HISTORY_STATE_KEY = "sjPlanQuery";

const TOKEN_RE = /^[A-Za-z0-9_-]{8,64}$/;

/** Minimal subset of the Web Storage API, so tests can inject a fake or a throwing one. */
export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const memory = new Map<string, string>();

/** Trim and cap a request exactly like the /plan page always has. */
export function normalizeQuery(text: string): string {
  return text.trim().slice(0, MAX_QUERY_LENGTH);
}

export function isHandoffToken(v: unknown): v is string {
  return typeof v === "string" && TOKEN_RE.test(v);
}

/** Opaque, unguessable token carrying no information about the request. */
export function newToken(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** The browser's sessionStorage, or null when it is missing or blocked (some private modes). */
export function sessionStore(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * Stash a request and return the token to navigate with, or null for an empty request.
 * Storage failures (blocked, quota) are swallowed: the in-memory copy still works for the
 * client-side navigation the landing prompt does.
 */
export function stashQuery(text: string, storage: StorageLike | null, token: string = newToken()): string | null {
  const q = normalizeQuery(text);
  if (!q) return null;
  memory.set(token, q);
  try {
    storage?.setItem(STORAGE_PREFIX + token, q);
  } catch {
    // Private mode / quota: memory copy is enough for a client-side navigation.
  }
  return token;
}

/** Read a stashed request once and delete every copy of it. Returns null when missing or invalid. */
export function takeQuery(token: string | null | undefined, storage: StorageLike | null): string | null {
  if (!isHandoffToken(token)) return null;
  let q = memory.get(token) ?? null;
  memory.delete(token);
  try {
    const stored = storage?.getItem(STORAGE_PREFIX + token) ?? null;
    if (q === null) q = stored;
    storage?.removeItem(STORAGE_PREFIX + token);
  } catch {
    // Storage blocked: rely on the memory copy.
  }
  const out = q === null ? "" : normalizeQuery(q);
  return out || null;
}

/** The request remembered on this history entry (refresh / back-forward), if any. */
export function queryFromHistoryState(state: unknown): string | null {
  if (!state || typeof state !== "object") return null;
  const v = (state as Record<string, unknown>)[HISTORY_STATE_KEY];
  if (typeof v !== "string") return null;
  return normalizeQuery(v) || null;
}

/** Keys the Next.js router owns in history.state. */
const ROUTER_STATE_KEYS = ["__NA", "_N", "__PRIVATE_NEXTJS_INTERNALS_TREE"];

/**
 * Data for `history.replaceState` that keeps other custom state and remembers `q`.
 * Router-owned keys are left out on purpose: Next.js's patched replaceState copies them
 * back itself, and passing `__NA` would make it skip syncing the router to the new URL
 * (which could later write the old `?q=` URL back).
 */
export function historyStateWith(state: unknown, q: string | null): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (state && typeof state === "object") {
    for (const [k, v] of Object.entries(state as Record<string, unknown>)) {
      if (!ROUTER_STATE_KEYS.includes(k) && k !== HISTORY_STATE_KEY) out[k] = v;
    }
  }
  if (q) out[HISTORY_STATE_KEY] = q;
  return out;
}

/**
 * `href` without the handoff token or legacy `q`, as a path + search + hash for replaceState.
 * Returns null when there is nothing to remove.
 */
export function cleanPlanUrl(href: string): string | null {
  const url = new URL(href);
  if (!url.searchParams.has(HANDOFF_PARAM) && !url.searchParams.has(LEGACY_PARAM)) return null;
  url.searchParams.delete(HANDOFF_PARAM);
  url.searchParams.delete(LEGACY_PARAM);
  const search = url.searchParams.toString();
  return `${url.pathname}${search ? `?${search}` : ""}${url.hash}`;
}

/** Test hook: forget every in-memory stash. */
export function clearMemoryForTests(): void {
  memory.clear();
}
