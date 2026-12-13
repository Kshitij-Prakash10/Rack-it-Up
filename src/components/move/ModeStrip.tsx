"use client";

import type { Segment } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { formatMinutes, MODE_META } from "../format";

/** Segments drawn as a transit strip; width ∝ minutes. */
export function ModeStrip({ segments, muted = false }: { segments: Segment[]; muted?: boolean }) {
  const { t } = useI18n();
  const total = segments.reduce((s, x) => s + Math.max(x.minutes, 1), 0) || 1;
  return (
    <div className={`flex h-7 w-full overflow-hidden rounded-full border border-ink/10 ${muted ? "grayscale" : ""}`} role="img" aria-label={segments.map((s) => `${t.modes[s.mode]} ${formatMinutes(s.minutes)}`).join(t.option.then)}>
      {segments.map((s, i) => {
        const m = MODE_META[s.mode];
        const pct = (Math.max(s.minutes, 1) / total) * 100;
        return (
          <div
            key={i}
            className="flex min-w-[28px] items-center justify-center gap-1 overflow-hidden whitespace-nowrap px-1.5 text-xs font-bold"
            style={{ width: `${pct}%`, background: m.color, color: m.text }}
            title={`${t.modes[s.mode]}: ${s.km.toFixed(1)} km, ${formatMinutes(s.minutes)}`}
          >
            <span aria-hidden>{m.emoji}</span>
            {pct > 22 ? <span>{formatMinutes(s.minutes)}</span> : null}
          </div>
        );
      })}
    </div>
  );
}
