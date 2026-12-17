"use client";

import { useEffect } from "react";
import { cleanSaved, EMPTY, mergeSaved, SAVED_KEYS, STORAGE_KEY, type SavedData, type SavedKey } from "@/lib/accounts/savedData";
import { onStoredWrite, readStored, writeStored } from "../../explore/useStored";

/** Account id whose data this browser holds. Its absence means the data here belongs to a guest. */
const OWNER_KEY = "sj_synced_account";
/** Set while a change made here hasn't reached the account. */
const UNSENT_KEY = "sj_unsent";
const PUSH_DELAY_MS = 700;

const isText = (v: unknown): v is string => typeof v === "string";
const owner = () => readStored(OWNER_KEY, "", isText);
const anything = (v: unknown): v is unknown => v !== undefined;
const onDevice = () => cleanSaved(Object.fromEntries(SAVED_KEYS.map((k) => [k, readStored<unknown>(STORAGE_KEY[k], EMPTY[k], anything)])));
const put = (data: SavedData, keys: readonly SavedKey[]) => keys.forEach((k) => writeStored(STORAGE_KEY[k], data[k]));

/** Forget an account's data in this browser. It is still in the account. */
function leave() {
  put(EMPTY, SAVED_KEYS);
  writeStored(OWNER_KEY, "");
  writeStored(UNSENT_KEY, "");
}

/**
 * Keeps a signed-in browser and its account in step: loads the account's saves, then sends each change.
 * The first time someone signs in here, what they saved as a guest is added to the account.
 * Signing out removes the account's data from this browser, so it isn't left on a shared device.
 */
export function CloudSync({ signedIn }: { signedIn: boolean }) {
  useEffect(() => {
    if (!signedIn) {
      if (owner()) leave();
      return;
    }
    let user: string | null = null;
    let stopped = false;
    const changed = new Set<SavedKey>();
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function push() {
      const keys = [...changed];
      changed.clear();
      // Cleared in Settings, or signed out or switched in another tab: this copy is no longer the account's.
      if (owner() !== user) return;
      const data = onDevice();
      const sent = await Promise.all(keys.map((key) =>
        fetch("/api/account/data", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, value: data[key] }), keepalive: true })
          .then((r) => r.ok).catch(() => false)));
      // Not saved: the next visit adds this browser's copy to the account instead of dropping it.
      writeStored(UNSENT_KEY, sent.includes(false) ? "1" : "");
    }
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void push(), PUSH_DELAY_MS);
    };
    const stop = onStoredWrite((storageKey) => {
      const key = SAVED_KEYS.find((k) => STORAGE_KEY[k] === storageKey);
      if (!key) return;
      changed.add(key);
      if (user) later(); // before the account has loaded, the change waits for it
    });
    // Leaving the page: don't lose the last change.
    const flush = () => {
      if (!user || changed.size === 0) return;
      clearTimeout(timer);
      void push();
    };
    window.addEventListener("pagehide", flush);

    void (async () => {
      try {
        const res = await fetch("/api/account/data", { signal: AbortSignal.timeout(10_000) });
        if (stopped) return;
        if (res.status === 401 && owner()) leave();
        if (!res.ok) return;
        const body = (await res.json()) as { user: string; data: SavedData };
        if (stopped) return;
        const account = cleanSaved(body.data);
        const held = owner();
        if (held && held !== body.user) leave();
        if (held === body.user && !readStored(UNSENT_KEY, "", isText)) {
          // Already in step, so the account is right about everything not changed since the page opened.
          put(account, SAVED_KEYS.filter((k) => !changed.has(k)));
        } else {
          const merged = mergeSaved(account, onDevice());
          put(merged, SAVED_KEYS);
          SAVED_KEYS.filter((k) => JSON.stringify(merged[k]) !== JSON.stringify(account[k])).forEach((k) => changed.add(k));
        }
        writeStored(OWNER_KEY, body.user);
        user = body.user;
        if (changed.size) later();
      } catch {
        // Offline or slow: everything still works from this browser, and the next visit syncs.
      }
    })();

    return () => {
      flush();
      stopped = true;
      stop();
      window.removeEventListener("pagehide", flush);
    };
  }, [signedIn]);
  return null;
}
