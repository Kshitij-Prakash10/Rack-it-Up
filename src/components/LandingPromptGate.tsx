"use client";

import Link from "next/link";
import { useAuth } from "./auth/AuthProvider";
import { LandingPrompt } from "./LandingPrompt";
import { HERO_PROMPTS } from "./PromptBox";

export function LandingPromptGate() {
  const { user, ready } = useAuth();

  if (ready && user) {
    return <LandingPrompt />;
  }

  return (
    <div className="space-y-2.5">
      <div
        aria-label="Trip planner preview (log in required)"
        className="rounded-[22px] border-2 border-ink/25 bg-card/85 p-2 shadow-[5px_5px_0_0_rgba(107,47,160,0.2)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-2 pb-2 pt-0.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft/75">
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5 text-metro/60"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            <span>Language:</span>
          </div>
          <span className="cursor-not-allowed rounded-full border border-line bg-paper px-3 py-1 text-xs font-bold text-ink-soft/75">
            8 languages (English, Hinglish, हिन्दी…)
          </span>
        </div>

        <textarea
          readOnly
          disabled
          rows={2}
          placeholder="Where, when, how much? Hinglish ya English — dono chalega."
          className="block w-full cursor-not-allowed resize-none rounded-2xl bg-transparent px-3 py-2.5 text-[17px] leading-snug text-ink-soft placeholder:text-ink-soft/60"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-1">
          <div className="flex min-w-0 max-w-full flex-wrap gap-1.5">
            {HERO_PROMPTS.map((p) => (
              <span
                key={p}
                className="max-w-full cursor-not-allowed rounded-2xl border border-line bg-paper px-3 py-1 text-left text-[13px] text-ink-soft/75"
              >
                “{p}”
              </span>
            ))}
          </div>
          <button
            type="button"
            disabled
            className="ml-auto inline-flex cursor-not-allowed items-center justify-center rounded-full bg-ink/30 px-5 py-2.5 text-sm font-bold text-white"
          >
            Plan my trip
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-metro/20 bg-metro-soft/60 px-3.5 py-2 text-xs text-ink">
        <span className="font-semibold text-metro">Preview only —</span>
        <span className="text-ink-soft">
          please{" "}
          <Link href="/login" className="font-bold text-ink underline underline-offset-2 hover:text-metro">
            log in
          </Link>{" "}
          or{" "}
          <Link href="/signup" className="font-bold text-metro underline underline-offset-2 hover:text-ink">
            sign up
          </Link>{" "}
          to unlock the multilingual trip planner.
        </span>
      </div>
    </div>
  );
}
