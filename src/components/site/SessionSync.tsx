"use client";

import { useEffect } from "react";
import { useSession } from "./SessionProvider";

/** Rendered by pages that know (server-side) whether someone is signed in; refreshes the client session if it is stale. */
export function SessionSync({ signedIn }: { signedIn: boolean }) {
  const { me, refresh } = useSession();
  const stale = me !== null && me.signedIn !== signedIn;
  useEffect(() => {
    if (stale) refresh();
  }, [stale, refresh]);
  return null;
}
