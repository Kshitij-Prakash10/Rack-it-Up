"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { AtlasState } from "@/features/explore/atlas";
import type { SearchHit } from "@/features/explore/search";
import { atlasStats, flattenCities, REGION_LABEL, REGIONS, type Region } from "@/features/explore/shared";
import type { City } from "@/lib/schemas";
import { CITY_INFO } from "@/lib/seed/cities";
import { CountUp } from "../motion/CountUp";
import { AtlasSearch } from "./AtlasSearch";
import { BucketList } from "./BucketList";
import { destinationLabels } from "./destinationLabels";
import { Quiz } from "./Quiz";
import { REGION_EMOJI, regionColor, regionInk } from "./regionStyle";
import { SpinWheel } from "./SpinWheel";
import { StatePanel } from "./StatePanel";
import { SwipeDeck } from "./SwipeDeck";
import { type Tab } from "./tabs";
import { TileMap } from "./TileMap";
import { isString, useBucket, useStored } from "./useStored";
import { useI18n } from "@/i18n/client";
import { cityName } from "@/i18n/names";

const TAB_EMOJI: Record<Tab, string> = { atlas: "🗺️", swipe: "💘", spin: "🎡", quiz: "🧠", bucket: "🧳" };
const SECONDARY_TABS: readonly Tab[] = ["quiz", "spin", "swipe", "bucket"];
const LIVE = Object.keys(CITY_INFO) as City[];

export function ExploreIndia({ states, initialState, initialTab }: { states: AtlasState[]; initialState: string | null; initialTab: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [selected, setSelected] = useState<string>(initialState ?? "karnataka");
  const [region, setRegion] = useState<Region | null>(null);
  const [searched, setSearched] = useState(0);
  const [homeId, setHomeId] = useStored<string>("sj_home_city", "", isString);
  const bucket = useBucket();
  const { locale, t: tr } = useI18n();
  const E = tr.explore;
  const L = destinationLabels[locale];
  const panelRef = useRef<HTMLDivElement>(null);

  const stats = useMemo(() => atlasStats(states), [states]);
  const cities = useMemo(() => flattenCities(states), [states]);
  const cityById = useMemo(() => new Map(cities.map((c) => [c.id, c])), [cities]);
  const state = states.find((s) => s.id === selected) ?? states[0];
  const home = LIVE.includes(homeId as City) ? cities.find((c) => c.live === homeId) ?? null : null;
  const savedCities = bucket.ids.map((id) => cityById.get(id)).filter((c): c is NonNullable<typeof c> => Boolean(c));

  const sync = useCallback((t: Tab, s: string | null) => {
    const sp = new URLSearchParams(window.location.search);
    if (t === "atlas") sp.delete("tab");
    else sp.set("tab", t);
    if (s) sp.set("state", s);
    const qs = sp.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, []);

  function goTab(t: Tab) {
    setTab(t);
    sync(t, t === "atlas" ? selected : null);
  }

  function openState(id: string, destinationId?: string) {
    setSelected(id);
    setTab("atlas");
    sync("atlas", id);
    // Wait for the atlas tab to render, then bring the panel into view on small screens.
    requestAnimationFrame(() => {
      const target = destinationId ? document.getElementById(destinationId) : null;
      (target ?? panelRef.current)?.scrollIntoView({ block: "start" });
      target?.focus({ preventScroll: true });
    });
  }

  function onSearch(hit: SearchHit) {
    if (hit.region !== region) setRegion(null);
    setSearched((n) => n + 1);
    openState(hit.stateId, hit.kind === "city" ? hit.id : undefined);
  }

  return (
    <div className="space-y-8">
      {/* Hero — decorative layers stay inside their own overflow-hidden child so AtlasSearch dropdown is NEVER clipped */}
      <section className="relative z-30 rounded-[20px] bg-gradient-to-br from-[#0e0b22] via-[#211548] to-[#0f383a] p-6 text-on-night shadow-[0_24px_60px_-32px_rgba(14,11,34,0.7)] sm:p-8">
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[20px]">
          <div className="absolute -left-16 -top-24 h-72 w-72 rounded-full bg-[#5324c4]/30 blur-3xl" />
          <div className="absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-[#00b894]/25 blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,200,55,0.08),transparent_60%)]" />
        </div>

        <div className="relative grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-end">
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-auto">{E.kicker}</p>
            <h1 className="font-display text-4xl font-extrabold leading-[1.04] sm:text-5xl">
              {E.title}{" "}
              <span className="text-auto">{E.titleEm}</span>
            </h1>
            <p className="max-w-xl text-sm text-white/85 sm:text-base">
              {E.lede}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-3 tabular-nums">
            {[
              { n: stats.states, l: E.stats[0] },
              { n: stats.uts, l: E.stats[1] },
              { n: stats.cities, l: E.stats[2] },
              { n: stats.liveCities, l: E.stats[3] },
            ].map((x) => (
              <div key={x.l} className="rounded-xl bg-white/10 p-3.5 ring-1 ring-white/15 backdrop-blur-sm">
                <dd className="font-display text-3xl font-extrabold text-white sm:text-4xl">
                  <CountUp to={x.n} />
                </dd>
                <dt className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/75">{x.l}</dt>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative z-40 mt-6">
          <AtlasSearch states={states} onSelect={onSearch} />
        </div>
      </section>

      {/* Navigation: Primary destination discovery + clearly separated secondary interactive modes */}
      <div
        role="tablist"
        aria-label={E.modes}
        className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-line bg-card p-3"
      >
        {/* Primary experience */}
        <button
          role="tab"
          id="tab-atlas"
          aria-selected={tab === "atlas"}
          aria-controls="panel-atlas"
          type="button"
          onClick={() => goTab("atlas")}
          className={`press flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-left transition ${
            tab === "atlas"
              ? "border-metro bg-metro text-white shadow-sm"
              : "border-line bg-paper text-ink hover:border-metro"
          }`}
        >
          <span aria-hidden className="text-lg">{TAB_EMOJI.atlas}</span>
          <span>
            <span className="block text-sm font-extrabold leading-tight">{E.tabs.atlas.label}</span>
            <span className={`block text-[11px] ${tab === "atlas" ? "text-white/80" : "text-ink-soft"}`}>
              {E.tabs.atlas.hint}
            </span>
          </span>
        </button>

        {/* Secondary interactive modes group */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="hidden text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft sm:inline">
            {L.secondaryModes}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SECONDARY_TABS.map((t) => {
              const on = tab === t;
              return (
                <button
                  key={t}
                  role="tab"
                  id={`tab-${t}`}
                  aria-selected={on}
                  aria-controls={`panel-${t}`}
                  type="button"
                  onClick={() => goTab(t)}
                  className={`press flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    on
                      ? "border-ink bg-ink text-paper"
                      : "border-line bg-paper text-ink hover:border-ink"
                  }`}
                >
                  <span aria-hidden>{TAB_EMOJI[t]}</span>
                  <span>{E.tabs[t].label}</span>
                  {t === "bucket" && bucket.ids.length ? (
                    <span className="rounded-full bg-auto px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-on-auto">
                      {bucket.ids.length}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <section role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} key={tab} className="sj-rise">
        {tab === "atlas" ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-bold uppercase tracking-[0.12em] text-ink-soft">{E.regions}</span>
              <button
                type="button"
                aria-pressed={region === null}
                onClick={() => setRegion(null)}
                className={`press rounded-xl border px-3 py-1.5 text-xs font-bold ${
                  region === null ? "border-ink bg-ink text-paper" : "border-line bg-card text-ink hover:border-ink"
                }`}
              >
                {E.all}
              </button>
              {REGIONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={region === r}
                  onClick={() => setRegion(region === r ? null : r)}
                  className={`press flex items-center gap-1.5 rounded-xl border-2 px-3 py-1 text-xs font-bold ${
                    region === r ? "border-ink" : "border-transparent"
                  }`}
                  style={{ background: regionColor(r), color: regionInk(r) }}
                >
                  <span aria-hidden>{REGION_EMOJI[r]}</span>
                  {tr.names.regions[r] ?? REGION_LABEL[r]}
                </button>
              ))}
              <label className="ml-auto flex items-center gap-2 text-xs font-semibold text-ink-soft">
                {E.distancesFrom}
                <select
                  value={home ? homeId : ""}
                  onChange={(e) => setHomeId(e.target.value)}
                  className="rounded-xl border border-line bg-card px-3 py-1.5 text-xs font-bold text-ink focus-visible:outline-2 focus-visible:outline-metro"
                >
                  <option value="">{E.pickHome}</option>
                  {LIVE.map((c) => (
                    <option key={c} value={c}>
                      {cityName(tr, c, CITY_INFO[c].label)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.15fr)]">
              <div className="lg:sticky lg:top-24 lg:self-start">
                <TileMap
                  states={states}
                  selectedId={state.id}
                  region={region}
                  onSelect={(id) => {
                    setSelected(id);
                    sync("atlas", id);
                  }}
                />
                <p className="mt-3 text-xs text-ink-soft">
                  {E.tileNote}
                </p>
              </div>
              <div ref={panelRef} className="scroll-mt-24">
                <StatePanel
                  key={`${state.id}:${searched}`}
                  state={state}
                  home={home}
                  homeLabel={home ? cityName(tr, homeId, CITY_INFO[homeId as City].label) : null}
                  saved={bucket.has}
                  onToggleSave={(id) => bucket.toggle(id)}
                />
              </div>
            </div>
          </div>
        ) : tab === "swipe" ? (
          <SwipeDeck states={states} saved={bucket.has} onSave={bucket.add} onOpenState={openState} />
        ) : tab === "spin" ? (
          <SpinWheel states={states} onOpenState={openState} />
        ) : tab === "quiz" ? (
          <Quiz states={states} onOpenState={openState} />
        ) : (
          <BucketList
            items={savedCities}
            onMove={(a, b) => bucket.move(bucket.ids.indexOf(savedCities[a].id), bucket.ids.indexOf(savedCities[b].id))}
            onRemove={bucket.remove}
            onClear={bucket.clear}
            onOpenState={openState}
          />
        )}
      </section>

      <p className="text-xs text-ink-soft">
        {E.footNote(stats.liveCities)}
        {E.atlasEnglish ? ` ${E.atlasEnglish}` : null}
      </p>
    </div>
  );
}
