"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { AtlasState } from "@/features/explore/atlas";
import { MONSOON, MONTH_NAMES, MONTHS, monthsFromBestTime } from "@/features/explore/seasons";
import { REGION_LABEL, REGIONS, type Region } from "@/features/explore/shared";
import type { Locale } from "@/i18n/config";
import { regionColor, regionInk, REGION_EMOJI } from "../explore/regionStyle";
import { useI18n } from "@/i18n/client";
import { atlasEn } from "@/i18n/atlas/display";
import { stateName } from "@/i18n/names";

const MOOD = ["❄️", "❄️", "🌸", "☀️", "🔥", "🌧️", "🌧️", "🌧️", "🌦️", "🍂", "🪔", "🎄"];

type SeasonKind = "winter" | "summer" | "monsoon" | "autumn";

function seasonKindFor(month: number): SeasonKind {
  if (month === 10 || month === 11 || month === 0 || month === 1) return "winter";
  if (month >= 2 && month <= 4) return "summer";
  if (month >= 5 && month <= 8) return "monsoon";
  return "autumn";
}

const SEASON_STYLE: Record<SeasonKind, { badge: string; bar: string; dot: string }> = {
  winter: { badge: "bg-metro-soft text-metro border-metro/25", bar: "bg-metro", dot: "bg-metro" },
  summer: { badge: "bg-auto/25 text-ink border-auto-deep/30", bar: "bg-auto-deep", dot: "bg-auto-deep" },
  monsoon: { badge: "bg-leaf-soft text-leaf border-leaf/25", bar: "bg-leaf", dot: "bg-leaf" },
  autumn: { badge: "bg-[#c7387f]/15 text-[#c7387f] border-[#c7387f]/25", bar: "bg-[#c7387f]", dot: "bg-[#c7387f]" },
};

const SEASON_LABELS: Record<Locale, Record<SeasonKind, string> & { exploreLink: string }> = {
  en: { winter: "Cool / Winter", summer: "Warm / Summer", monsoon: "Monsoon", autumn: "Post-monsoon", exploreLink: "Explore state" },
  hi: { winter: "सर्दी / सुहावना", summer: "गर्मी", monsoon: "मानसून", autumn: "शरद", exploreLink: "राज्य देखें" },
  kn: { winter: "ಚಳಿಗಾಲ", summer: "ಬೇಸಿಗೆ", monsoon: "ಮುಂಗಾರು", autumn: "ಶರತ್ಕಾಲ", exploreLink: "ರಾಜ್ಯ ನೋಡಿ" },
  ta: { winter: "குளிர்காலம்", summer: "கோடைக்காலம்", monsoon: "பருவமழை", autumn: "பின்-பருவமழை", exploreLink: "மாநிலம் பார்" },
  te: { winter: "శీతాకాలం", summer: "వేసవి", monsoon: "వర్షాకాలం", autumn: "శరదృతువు", exploreLink: "రాష్ట్రం చూడండి" },
  mr: { winter: "हिवाळा", summer: "उन्हाळा", monsoon: "पावसाळा", autumn: "शरद", exploreLink: "राज्य पहा" },
};

export function SeasonFinder({ states, initialMonth }: { states: AtlasState[]; initialMonth: number }) {
  const [month, setMonth] = useState(initialMonth);
  const [region, setRegion] = useState<Region | null>(null);
  const { locale, t } = useI18n();
  const S = t.seasons;
  const SL = SEASON_LABELS[locale];
  const monthName = (i: number) => t.names.months[i] ?? MONTH_NAMES[i];
  const regionName = (r: Region) => t.names.regions[r] ?? REGION_LABEL[r];
  const seasons = useMemo(() => new Map(states.map((s) => [s.id, monthsFromBestTime(atlasEn(s).bestTime)])), [states]);
  const counts = MONTHS.map((_, m) => states.filter((s) => seasons.get(s.id)!.includes(m)).length);
  const max = Math.max(...counts, 1);
  const good = states.filter((s) => seasons.get(s.id)!.includes(month) && (!region || s.region === region));
  const rows = states.filter((s) => !region || s.region === region);
  const activeSeason = seasonKindFor(month);

  function pick(m: number) {
    setMonth(m);
    window.history.replaceState(null, "", `?m=${m + 1}`);
  }

  return (
    <div className="min-w-0 space-y-8">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">{S.kicker}</p>
          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${SEASON_STYLE[activeSeason].badge}`}>
            {MOOD[month]} {SL[activeSeason]}
          </span>
        </div>
        <h1 className="font-display text-3xl font-extrabold leading-tight sm:text-5xl">
          {S.title} <span className="text-gradient">{monthName(month)}</span>
        </h1>
        <p className="max-w-2xl text-sm text-ink-soft sm:text-base">{S.lede}</p>
      </header>

      {/* Month selector with seasonal category accents — 4 cols on narrow 320px screens for zero horizontal overflow */}
      <div className="space-y-3 rounded-[20px] border border-line bg-card p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-ink-soft">
          {(["winter", "summer", "monsoon", "autumn"] as const).map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${SEASON_STYLE[k].dot}`} />
              <span>{SL[k]}</span>
            </span>
          ))}
        </div>

        <div role="radiogroup" aria-label={S.month} className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 lg:grid-cols-12">
          {MONTHS.map((m, i) => {
            const on = i === month;
            const kind = seasonKindFor(i);
            return (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => pick(i)}
                title={S.inSeason(counts[i])}
                className={`press group flex h-24 min-w-0 flex-col items-center justify-end gap-1 rounded-xl border-2 p-1.5 transition ${
                  on
                    ? "border-ink bg-ink text-paper shadow-sm"
                    : "border-line bg-paper text-ink hover:border-metro"
                }`}
              >
                <span className="text-[10px] font-bold tabular-nums opacity-85">{counts[i]}</span>
                <span
                  className={`w-full rounded-md transition-all duration-300 motion-reduce:transition-none ${
                    on ? "bg-auto" : `${SEASON_STYLE[kind].bar} opacity-75 group-hover:opacity-100`
                  }`}
                  style={{ height: `${Math.max(6, Math.round((counts[i] / max) * 40))}px` }}
                />
                <span className="truncate text-[11px] font-extrabold">{t.names.monthsShort[i] ?? m}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Region filters */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={region === null}
          onClick={() => setRegion(null)}
          className={`press rounded-xl border px-3 py-1.5 text-xs font-bold ${
            region === null ? "border-ink bg-ink text-paper" : "border-line bg-card text-ink hover:border-ink"
          }`}
        >
          {S.allRegions}
        </button>
        {REGIONS.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={region === r}
            onClick={() => setRegion(region === r ? null : r)}
            className={`press rounded-xl border-2 px-3 py-1 text-xs font-bold ${
              region === r ? "border-ink" : "border-transparent"
            }`}
            style={{ background: regionColor(r), color: regionInk(r) }}
          >
            {REGION_EMOJI[r]} {regionName(r)}
          </button>
        ))}
      </div>

      {MONSOON.includes(month) ? (
        <p className="rounded-[20px] border border-leaf/30 bg-leaf-soft p-4 text-sm text-ink">
          <strong className="text-leaf">{S.monsoon}</strong> {S.monsoonBody}
        </p>
      ) : null}

      {/* Destination cards */}
      <section aria-live="polite" className="space-y-4">
        <h2 className="font-display text-2xl font-extrabold tabular-nums">{S.picks(good.length, monthName(month))}</h2>
        <ul key={`${month}-${region}`} className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {good.map((s) => (
            <li key={s.id} className="min-w-0">
              <Link
                href={`/explore?state=${s.id}`}
                className="press group flex h-full flex-col overflow-hidden rounded-[20px] border border-line bg-card transition hover:border-metro hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2 p-4" style={{ background: regionColor(s.region), color: regionInk(s.region) }}>
                  <span className="truncate font-display text-lg font-extrabold">{stateName(t, s)}</span>
                  <span className="shrink-0 rounded-lg bg-black/15 px-2 py-0.5 text-[11px] font-bold">
                    {s.bestTime}
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <p className="text-sm font-semibold text-ink">{s.tagline}</p>
                  <p className="text-xs text-ink-soft">{S.dontMiss} {s.famousFor.slice(0, 2).join(" · ")}</p>
                  <span className="mt-auto pt-1 text-xs font-bold text-metro group-hover:underline">
                    {SL.exploreLink} →
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Year calendar: one row per state, safely scrollable inside its own container */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-extrabold">{S.year}</h2>
        <div className="relative max-w-full overflow-x-auto rounded-[20px] border border-line bg-card">
          <table className="w-full min-w-[640px] border-separate border-spacing-0 text-xs">
            <caption className="sr-only">{S.caption}</caption>
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 z-10 bg-card p-2.5 text-left font-bold">{S.stateUt}</th>
                {MONTHS.map((m, i) => (
                  <th key={m} scope="col" className={`p-1.5 text-center font-bold ${i === month ? "text-metro" : "text-ink-soft"}`}>
                    {t.names.monthsShort[i] ?? m}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const months = seasons.get(s.id)!;
                return (
                  <tr key={s.id} className="hover:bg-paper">
                    <th scope="row" className="sticky left-0 z-10 bg-card p-2.5 text-left font-semibold">
                      <Link href={`/explore?state=${s.id}`} className="hover:text-metro hover:underline">{stateName(t, s)}</Link>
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
