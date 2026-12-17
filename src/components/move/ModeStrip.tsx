"use client";

import { useState } from "react";
import type { Segment } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { ModeIcon } from "../icons";
import { formatMinutes, MODE_META } from "../format";

/** Segments drawn as a transit strip; width ∝ minutes, with interactive hover/focus readout. */
export function ModeStrip({ segments, muted = false }: { segments: Segment[]; muted?: boolean }) {
  const { t } = useI18n();
  const [active, setActive] = useState<number | null>(null);
  const total = segments.reduce((s, x) => s + Math.max(x.minutes, 1), 0) || 1;
  const focused = active !== null ? segments[active] : null;
  return (
    <div className="relative">
      <div
        className={`flex h-7 w-full overflow-hidden rounded-full border border-ink/10 ${muted ? "grayscale" : ""}`}
        role="img"
        aria-label={segments.map((s) => `${t.modes[s.mode]} ${formatMinutes(s.minutes)}`).join(t.option.then)}
      >
        {segments.map((s, i) => {
          const m = MODE_META[s.mode];
          const pct = (Math.max(s.minutes, 1) / total) * 100;
          return (
            <div
              key={i}
              tabIndex={0}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive((cur) => (cur === i ? null : cur))}
              onFocus={() => setActive(i)}
              onBlur={() => setActive((cur) => (cur === i ? null : cur))}
              className="flex min-w-[30px] cursor-default items-center justify-center gap-1 overflow-hidden whitespace-nowrap px-1.5 text-xs font-bold transition-[width,filter] duration-300 hover:brightness-105 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-white"
              style={{ width: `${pct}%`, background: m.color, color: m.text }}
              title={`${t.modes[s.mode]}: ${s.km.toFixed(1)} km, ${formatMinutes(s.minutes)}`}
            >
              <ModeIcon mode={s.mode} size={14} />
              {pct > 22 ? <span>{formatMinutes(s.minutes)}</span> : null}
            </div>
          );
        })}
      </div>
      {focused ? (
        <div
          role="tooltip"
          className="pointer-events-none absolute -top-8 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-night px-2.5 py-1 text-[11px] font-semibold text-on-night shadow-md"
        >
          {t.modes[focused.mode]} · {focused.km.toFixed(1)} km · {formatMinutes(focused.minutes)}
        </div>
      ) : null}
    </div>
  );
}
