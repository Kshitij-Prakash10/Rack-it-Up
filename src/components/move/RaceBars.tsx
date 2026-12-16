"use client";

import type { TransportOption } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { MODE_META, formatInrRange, formatMinutes } from "../format";

/**
 * Two small bar charts (never one dual-axis chart): fare and door-to-door minutes per option.
 * Bars carry the leading mode's colour (identity); numbers stay in text ink.
 * The option cards below are the table view.
 */
function Bars({ title, rows, value, label, recommendedId }: {
  title: string;
  rows: TransportOption[];
  value: (o: TransportOption) => number;
  label: (o: TransportOption) => string;
  recommendedId: string;
}) {
  const max = Math.max(1, ...rows.map(value));
  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-ink-soft">{title}</figcaption>
      <ul className="space-y-2">
        {rows.map((o, i) => {
          const meta = MODE_META[o.modes.find((m) => m !== "walk") ?? o.modes[0] ?? "walk"];
          const pct = Math.max(3, (value(o) / max) * 100);
          const best = o.id === recommendedId;
          return (
            <li key={o.id} className="group grid grid-cols-[minmax(0,7.5rem)_1fr] items-center gap-2 text-xs" title={`${o.label}: ${label(o)}`}>
              <span className={`truncate ${best ? "font-extrabold text-ink" : "font-semibold text-ink-soft"}`}>
                <span aria-hidden className="mr-1">{meta.emoji}</span>
                {o.label}
              </span>
              <span className="relative flex h-6 items-center">
                <span
                  className="sj-grow block h-3.5 rounded-r-[4px] transition-[filter] group-hover:brightness-110"
                  style={{ width: `${pct}%`, background: meta.color, "--i": i, outline: best ? "2px solid var(--color-ink)" : undefined, outlineOffset: 1 } as React.CSSProperties}
                />
                <span className="ml-1.5 whitespace-nowrap font-bold text-ink">{label(o)}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}

export function RaceBars({ options, recommendedId }: { options: TransportOption[]; recommendedId: string }) {
  const rows = options.filter((o) => !o.excluded);
  const { t } = useI18n();
  const U = t.ui;
  if (rows.length < 2) return null;
  return (
    <section aria-label={U.glanceLabel} className="sj-rise rounded-[20px] border border-line bg-card p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-extrabold">{U.glance}</h2>
        <span className="text-[11px] font-semibold text-ink-soft">{U.glanceHint}</span>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Bars title={U.fareBar} rows={rows} value={(o) => o.costMaxInr} label={(o) => formatInrRange(o.costMinInr, o.costMaxInr)} recommendedId={recommendedId} />
        <Bars title={U.timeBar} rows={rows} value={(o) => o.minutes} label={(o) => formatMinutes(o.minutes)} recommendedId={recommendedId} />
      </div>
    </section>
  );
}
