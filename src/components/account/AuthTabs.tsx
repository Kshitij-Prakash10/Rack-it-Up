"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { AccountForm } from "./AccountForm";

type Mode = "signup" | "login";

/** Front-page account card: Sign up and Log in as two tabs over one form. */
export function AuthTabs({ enabled, google, notice }: { enabled: boolean; google: boolean; notice?: string }) {
  const { t } = useI18n();
  const [mode, setMode] = useState<Mode>("signup");
  const tabs: { id: Mode; label: string }[] = [
    { id: "signup", label: t.landing.signUp },
    { id: "login", label: t.landing.logIn },
  ];
  return (
    <div className="relative mx-auto w-full max-w-md rounded-[26px] border-2 border-ink bg-card p-5 shadow-[8px_8px_0_0_var(--color-ink)] sm:p-7">
      {/* A boarding-pass stub: the perforation reads as "ticket", not decoration. */}
      <span aria-hidden className="absolute -left-[11px] top-[86px] h-5 w-5 rounded-full border-2 border-ink bg-paper [clip-path:inset(0_0_0_50%)]" />
      <span aria-hidden className="absolute -right-[11px] top-[86px] h-5 w-5 rounded-full border-2 border-ink bg-paper [clip-path:inset(0_50%_0_0)]" />
      <div role="tablist" aria-label={t.landing.account} className="grid grid-cols-2 gap-1 rounded-full border border-line bg-paper p-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={mode === tab.id}
            aria-controls="auth-panel"
            onClick={() => setMode(tab.id)}
            className={`rounded-full px-4 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-metro ${mode === tab.id ? "bg-ink text-paper" : "text-ink-soft hover:text-ink"}`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div aria-hidden className="my-5 border-t-2 border-dashed border-line" />
      <div id="auth-panel" role="tabpanel" aria-labelledby={`tab-${mode}`}>
        <AccountForm key={mode} mode={mode} enabled={enabled} google={google} notice={notice} embedded />
      </div>
    </div>
  );
}
