"use client";

import { useEffect, useState } from "react";
import type { DepartureTimes } from "@/features/transport/departures";
import type { TransportRequestInput } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { postJson } from "../api";
import { formatInr, formatInrRange, formatMinutes } from "../format";
import { MoonIcon } from "../icons";
import { Card } from "../ui";

/** Our pick at nearby departure times. An extra: if it can't load, the comparison stands without it. */
export function DepartureStrip({ request, disabled, onPick }: { request: TransportRequestInput; disabled: boolean; onPick: (at: string) => void }) {
  const { t } = useI18n();
  const m = t.move.times;
  const [loaded, setLoaded] = useState<{ request: TransportRequestInput; times: DepartureTimes | null } | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    postJson<DepartureTimes>("/api/transport/times", request, { signal: ctrl.signal })
      .then((times) => setLoaded({ request, times }))
      .catch(() => {
        if (!ctrl.signal.aborted) setLoaded({ request, times: null });
      });
    return () => ctrl.abort();
  }, [request]);

  const times = loaded?.times;
  if (!times || times.slots.length < 2) return null;
  // Until the new answer arrives, the old one stays dimmed so the page doesn't jump.
  const stale = loaded.request !== request;
  const s = times.suggestion;
  // Fares are estimates, so the saving is shown to the nearest ₹10.
  const inrSaved = s ? Math.round(s.inrSaved / 10) * 10 : 0;
  const maxMin = Math.max(...times.slots.map((slot) => slot.minutes), 1);

  return (
    <Card className={`p-4 ${stale ? "opacity-60" : ""}`} aria-busy={stale}>
      <h2 className="text-lg font-bold">{m.title}</h2>
      <p className="mt-1 text-sm text-ink-soft" role="status">
        {s
          ? m.better(s.at, s.minutesSaved > 0 ? `~${formatMinutes(s.minutesSaved)}` : null, inrSaved > 0 ? `~${formatInr(inrSaved)}` : null)
          : times.nightSkipped
            ? m.night
            : m.none}
      </p>
      <ul className="mt-3 flex gap-2 overflow-x-auto p-1">
        {times.slots.map((slot) => {
          const chosen = slot.at === request.departAt;
          const isBest = slot.at === s?.at;
          const barPct = Math.max(18, Math.round((slot.minutes / maxMin) * 100));
          return (
            <li key={slot.at} className="shrink-0">
              <button
                type="button"
                aria-pressed={chosen}
                // Not `disabled`: that would drop keyboard focus while the new time loads.
                aria-disabled={disabled || stale}
                onClick={() => {
                  if (!chosen && !disabled && !stale) onPick(slot.at);
                }}
                className={`press relative flex h-full w-32 flex-col overflow-hidden rounded-[14px] border p-2.5 text-left text-sm transition-colors ${
                  chosen ? "border-2 border-ink bg-paper" : isBest ? "border-2 border-leaf bg-leaf-soft" : "border-line bg-card hover:bg-paper"
                }`}
              >
                <span className="flex items-center gap-1 font-bold">
                  {slot.at} {slot.night ? <MoonIcon size={13} className="text-metro" /> : null}
                </span>
                <span className="block font-semibold">{formatMinutes(slot.minutes)}</span>
                <span className="block">
                  {slot.costEstimated ? "~" : ""}
                  {formatInrRange(slot.costMinInr, slot.costMaxInr)}
                </span>
                <span className="mt-0.5 block text-xs text-ink-soft">{slot.label}</span>
                <span aria-hidden className="mt-auto block h-1.5 w-full overflow-hidden rounded-full bg-line/60 pt-0">
                  <span
                    className={`block h-full rounded-full transition-[width] duration-300 ${isBest ? "bg-leaf" : chosen ? "bg-metro" : "bg-ink-soft/45"}`}
                    style={{ width: `${barPct}%` }}
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-ink-soft">{m.note}</p>
    </Card>
  );
}
