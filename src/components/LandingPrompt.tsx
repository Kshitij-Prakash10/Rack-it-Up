"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PromptBox } from "./PromptBox";
import { HANDOFF_PARAM, sessionStore, stashQuery } from "./plan/handoff/store";

export function LandingPrompt() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <PromptBox
      busy={busy}
      onSubmit={(text) => {
        // Keep the request out of the URL (history, server/CDN logs, screenshots):
        // stash it under an opaque one-time token that /plan reads and deletes.
        const token = stashQuery(text, sessionStore());
        if (!token) return;
        setBusy(true);
        router.push(`/plan?${HANDOFF_PARAM}=${token}`);
      }}
    />
  );
}
