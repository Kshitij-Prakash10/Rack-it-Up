"use client";

import { useEffect, useState } from "react";
import { PlanView } from "../PlanView";
import {
  cleanPlanUrl,
  historyStateWith,
  normalizeQuery,
  queryFromHistoryState,
  sessionStore,
  takeQuery,
} from "./store";

/**
 * False until the first /plan render in this document has settled. A remembered request
 * in history state is only trusted then (a refresh) or with a token (back/forward to a
 * handoff entry), never on an in-app link to a fresh /plan, which should start empty.
 */
let settledOnce = false;

/**
 * Resolves the trip request for /plan and renders PlanView with it as `initialQuery`.
 *
 * Sources, first match wins:
 *  - `legacyQuery`: an old `/plan?q=` link (kept working; rendered on the server as before);
 *  - `token`: a one-time stash written by the landing prompt (read and deleted here);
 *  - this history entry's state: a refresh or back/forward to a page already planned.
 * Then the address bar is cleaned to `/plan` (no `q`, no token) and the request is kept
 * only in this entry's history state (same tab, never sent anywhere), so a refresh or
 * back/forward plans the same request again (as the old `?q=` URL did), while a fresh
 * visit to /plan (typed URL, header link) starts empty.
 */
export function PlanHandoff({ legacyQuery, token }: { legacyQuery: string; token: string | null }) {
  const initial = normalizeQuery(legacyQuery);
  const [query, setQuery] = useState(initial);

  useEffect(() => {
    const state: unknown = window.history.state;
    const remembered = queryFromHistoryState(state);
    const trustState = token !== null || !settledOnce;
    const q = initial || takeQuery(token, sessionStore()) || (trustState ? remembered : null);
    const clean = cleanPlanUrl(window.location.href);
    if (q || clean || remembered) {
      try {
        window.history.replaceState(historyStateWith(state, q), "", clean ?? undefined);
      } catch {
        // History API refused (very old/locked-down browser): planning still works.
      }
    }
    // Deferred so the state update happens in a callback, not the effect body (and so a
    // StrictMode effect replay in dev still sees the first-render flag unset).
    const t = setTimeout(() => {
      settledOnce = true;
      if (q && q !== initial) setQuery(q);
    }, 0);
    return () => clearTimeout(t);
  }, [initial, token]);

  // Remount PlanView when the request resolves so it auto-runs exactly as with `?q=`.
  return <PlanView key={query} initialQuery={query} />;
}
