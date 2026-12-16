"use client";

import { useEffect, useState } from "react";
import { PlanView } from "../PlanView";
import { readSharedHash, type SharedTrip } from "../shareLink";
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

/** Key inside `history.state` that remembers a shared link's details, next to the request itself. */
const SHARED_STATE_KEY = "sjPlanShared";

/**
 * Resolves the trip request for /plan and renders PlanView with it as `initialQuery`.
 *
 * Sources, first match wins:
 *  - a shared link's `#` part (see shareLink.ts), which also carries edited details;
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
  const [request, setRequest] = useState<{ query: string; shared?: SharedTrip }>({ query: initial });

  useEffect(() => {
    const state: unknown = window.history.state;
    const remembered = queryFromHistoryState(state);
    const trustState = token !== null || !settledOnce;
    const hash = window.location.hash.slice(1);
    const linked = readSharedHash(hash);
    const given = linked ? null : initial || takeQuery(token, sessionStore());
    // A refresh of a shared plan: its details were kept on this history entry.
    const keptHash = !linked && !given && trustState ? (state as Record<string, unknown> | null)?.[SHARED_STATE_KEY] : null;
    const shared = linked ?? readSharedHash(keptHash);
    const q = shared?.query || given || (trustState ? remembered : null);
    const href = linked ? window.location.href.split("#")[0] : window.location.href;
    const clean = cleanPlanUrl(href) ?? (linked ? href : null);
    if (q || clean || remembered) {
      try {
        const next = historyStateWith(state, q);
        delete next[SHARED_STATE_KEY];
        if (shared) next[SHARED_STATE_KEY] = linked ? hash : keptHash;
        window.history.replaceState(next, "", clean ?? undefined);
      } catch {
        // History API refused (very old/locked-down browser): planning still works.
      }
    }
    // Deferred so the state update happens in a callback, not the effect body (and so a
    // StrictMode effect replay in dev still sees the first-render flag unset).
    const t = setTimeout(() => {
      settledOnce = true;
      if (q && (shared || q !== initial)) setRequest({ query: q, shared: shared?.trip });
    }, 0);
    return () => clearTimeout(t);
  }, [initial, token]);

  // Opening a shared link while already on /plan only changes the `#`, so start over with it.
  useEffect(() => {
    const onHash = () => {
      if (readSharedHash(window.location.hash.slice(1))) window.location.reload();
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // Remount PlanView when the request resolves so it auto-runs exactly as with `?q=`.
  return <PlanView key={JSON.stringify(request)} initialQuery={request.query} shared={request.shared} />;
}
