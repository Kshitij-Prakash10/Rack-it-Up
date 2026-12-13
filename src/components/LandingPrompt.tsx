"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PromptBox } from "./PromptBox";

export function LandingPrompt() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <PromptBox
      busy={busy}
      onSubmit={(text) => {
        setBusy(true);
        router.push(`/plan?q=${encodeURIComponent(text)}`);
      }}
    />
  );
}
