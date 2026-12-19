"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { AtlasState } from "@/features/explore/atlas";
import { MONSOON, MONTH_NAMES, MONTHS, monthsFromBestTime } from "@/features/explore/seasons";
import { REGION_LABEL, REGIONS, type Region } from "@/features/explore/shared";
import { regionColor, regionInk, REGION_EMOJI } from "../explore/regionStyle";
import { useI18n } from "@/i18n/client";
import { atlasEn } from "@/i18n/atlas/display";
import { stateName } from "@/i18n/names";

const MOOD = ["❄️", "❄️", "🌸", "☀️", "🔥", "🌧️", "🌧️", "🌧️", "🌦️", "🍂", "🪔", "🎄"];

export function SeasonFinder({ states, initialMonth }: { states: AtlasState[]; initialMonth: number }) {
  const [month, setMonth] = useState(initialMonth);
  const [region, setRegion] = useState<Region | null>(null);
  const { t } = useI18n();
  const S = t.seasons;
  const monthName = (i: number) => t.names.months[i] ?? MONTH_NAMES[i];
  const regionName = (r: Region) => t.names.regions[r] ?? REGION_LABEL[r];
  const seasons = useMemo(() => new Map(states.map((s) => [s.id, monthsFromBestTime(atlasEn(s).bestTime)])), [states]);
  const counts = MONTHS.map((_, m) => states.filter((s) => seasons.get(s.id)!.includes(m)).length);
  const max = Math.max(...counts);
  const good = states.filter((s) => seasons.get(s.id)!.includes(month) && (!region || s.region === region));
  const rows = states.filter((s) => !region || s.region === region);

  function pick(m: number) {
    setMonth(m);
    window.history.replaceState(null, "", `?m=${m + 1}`);
  }

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">{S.kicker}</p>
        <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">
          {S.title} <span className="text-gradient">{monthName(month)}</span> {MOOD[month]}
        </h1>
        <p className="max-w-2xl text-ink-soft">{S.lede}</p>
      </header>

      {/* Month picker = a small bar chart of states in season */}
      <div role="radiogroup" aria-label={S.month} className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
        {MONTHS.map((m, i) => {
          const on = i === month;
          return (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => pick(i)}
              title={S.inSeason(counts[i])}
              className={`press group flex h-28 flex-col items-center justify-end gap-1 rounded-2xl border-2 p-1.5 transition ${on ? "border-ink bg-ink text-paper shadow-[3px_3px_0_0_var(--color-auto)]" : "border-line bg-card hover:border-ink"}`}
            >
              <span className="text-[10px] font-bold tabular-nums opacity-80">{counts[i]}</span>
              <span className={`w-full rounded-md transition-all duration-500 ${on ? "bg-auto" : "bg-metro/40 group-hover:bg-metro"}`} style={{ height: `${(counts[i] / max) * 48}px` }} />
              <span className="text-xs font-extrabold">{t.names.monthsShort[i] ?? m}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-pressed={region === null} onClick={() => setRegion(null)} className={`press rounded-full border-2 px-3 py-1 text-xs font-bold ${region === null ? "border-ink bg-ink text-paper" : "border-line bg-card"}`}>{S.allRegions}</button>
        {REGIONS.map((r) => (
          <button key={r} type="button" aria-pressed={region === r} onClick={() => setRegion(region === r ? null : r)} className={`press rounded-full border-2 px-3 py-1 text-xs font-bold ${region === r ? "border-ink" : "border-transparent"}`} style={{ background: regionColor(r), color: regionInk(r) }}>
            {REGION_EMOJI[r]} {regionName(r)}
          </button>
        ))}
      </div>

      {MONSOON.includes(month) ? (
        <p className="rounded-2xl border border-metro/25 bg-metro-soft p-4 text-sm"><strong>{S.monsoon}</strong> {S.monsoonBody}</p>
      ) : null}

      <section aria-live="polite" className="space-y-3">
        <h2 className="font-display text-2xl font-extrabold">{S.picks(good.length, monthName(month))}</h2>
        <ul key={`${month}-${region}`} className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {good.map((s) => (
            <li key={s.id}>
              <Link href={`/explore?state=${s.id}`} className="press group block h-full overflow-hidden rounded-2xl border border-line bg-card hover:border-ink">
                <div className="flex items-center justify-between p-3" style={{ background: regionColor(s.region), color: regionInk(s.region) }}>
                  <span className="font-display text-lg font-extrabold">{stateName(t, s)}</span>
                  <span className="text-xs font-bold opacity-90">{s.bestTime}</span>
                </div>
                <div className="space-y-1 p-3">
                  <p className="text-sm font-semibold">{s.tagline}</p>
                  <p className="text-xs text-ink-soft">{S.dontMiss} {s.famousFor.slice(0, 2).join(" · ")}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Year calendar: one row per state */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-extrabold">{S.year}</h2>
        <div className="relative overflow-x-auto rounded-2xl border border-line bg-card">
          <table className="w-full min-w-[640px] border-separate border-spacing-0 text-xs">
            <caption className="sr-only">{S.caption}</caption>
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 bg-card p-2 text-left font-bold">{S.stateUt}</th>
                {MONTHS.map((m, i) => (
                  <th key={m} scope="col" className={`p-1 text-center font-bold ${i === month ? "text-metro" : "text-ink-soft"}`}>{t.names.monthsShort[i] ?? m}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const months = seasons.get(s.id)!;
                return (
                  <tr key={s.id} className="hover:bg-paper">
                    <th scope="row" className="sticky left-0 bg-card p-2 text-left font-semibold">
                      <Link href={`/explore?state=${s.id}`} className="hover:text-metro">{stateName(t, s)}</Link>
                    </th>
                    {MONTHS.map((m, i) => {
                      const on = months.includes(i);
                      return (
                        <td key={m} className={`p-0.5 ${i === month ? "bg-metro-soft/60" : ""}`}>
                          <span
                            title={S.cell(stateName(t, s), on, monthName(i))}
                            className="block h-5 rounded"
                            style={on ? { background: regionColor(s.region) } : { background: "var(--color-line)", opacity: 0.45 }}
                          >
                            <span className="sr-only">{on ? S.best : "—"}</span>
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-ink-soft">{S.note}</p>
      </section>
    </div>
  );
}
