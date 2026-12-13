"use client";

import { useState } from "react";
import { Button, Spinner } from "./ui";
import { usePreferences } from "@/components/site/PreferencesProvider";

export const HERO_PROMPTS = [
  "Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye",
  "Airport to Indiranagar at 10 pm, 2 days, ₹3,000 budget",
] as const;

export function PromptBox({
  initial = "",
  onSubmit,
  busy = false,
  submitLabel = "Plan my trip",
  autoFocus = false,
}: {
  initial?: string;
  onSubmit: (text: string) => void;
  busy?: boolean;
  submitLabel?: string;
  autoFocus?: boolean;
}) {
  const { t } = usePreferences();
  const [text, setText] = useState(initial);
  const trimmed = text.trim();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (trimmed && !busy) onSubmit(trimmed.slice(0, 500));
      }}
      className="rounded-[22px] border-2 border-ink bg-card p-2 shadow-[5px_5px_0_0_var(--color-metro)]"
    >
      <label htmlFor="trip-prompt" className="sr-only">
        {t("describeTrip")}
      </label>
      <textarea
        id="trip-prompt"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (trimmed && !busy) onSubmit(trimmed.slice(0, 500));
          }
        }}
        rows={2}
        maxLength={500}
        autoFocus={autoFocus}
        placeholder={t("promptPlaceholder")}
        className="block w-full resize-none rounded-2xl bg-transparent px-3 py-2.5 text-[17px] leading-snug text-ink placeholder:text-ink-soft/70 focus:outline-none"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-1">
        <div className="flex min-w-0 max-w-full flex-wrap gap-1.5">
          {HERO_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setText(p)}
              className="max-w-full rounded-2xl border border-metro/25 bg-metro-soft px-3 py-1 text-left text-[13px] text-metro hover:border-metro"
              title={p}
            >
              “{p}”
            </button>
          ))}
        </div>
        <Button type="submit" disabled={!trimmed || busy} className="ml-auto">
          {busy ? <Spinner /> : null}
          {submitLabel === "Plan my trip" ? t("planMyTrip") : submitLabel}
        </Button>
      </div>
    </form>
  );
}
