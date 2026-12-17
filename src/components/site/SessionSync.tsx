"use client";

import { useEffect } from "react";
import { useSession } from "./SessionProvider";

/** Rendered by pages that know (server-side) who is signed in; refreshes the client session if it is stale. */
export function SessionSync({ username }: { username: string | null }) {
  const { me, refresh } = useSession();
  const stale = me !== null && (me.signedIn ? (me.user?.username ?? null) : null) !== username;
  useEffect(() => {
    if (stale) refresh();
  }, [stale, refresh]);
  return null;
}
