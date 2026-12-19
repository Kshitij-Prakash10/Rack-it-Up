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
import { Quiz } from "./Quiz";
import { REGION_EMOJI, regionColor, regionInk } from "./regionStyle";
import { SpinWheel } from "./SpinWheel";
import { StatePanel } from "./StatePanel";
import { SwipeDeck } from "./SwipeDeck";
import { TABS, type Tab } from "./tabs";
import { TileMap } from "./TileMap";
import { isString, useBucket, useStored } from "./useStored";
import { useI18n } from "@/i18n/client";
import { cityName } from "@/i18n/names";


const TAB_EMOJI: Record<Tab, string> = { atlas: "🗺️", swipe: "💘", spin: "🎡", quiz: "🧠", bucket: "🧳" };

const LIVE = Object.keys(CITY_INFO) as City[];

export function ExploreIndia({ states, initialState, initialTab }: { states: AtlasState[]; initialState: string | null; initialTab: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [selected, setSelected] = useState<string>(initialState ?? "karnataka");
  const [region, setRegion] = useState<Region | null>(null);
  const [searched, setSearched] = useState(0);
  const [homeId, setHomeId] = useStored<string>("sj_home_city", "", isString);
  const bucket = useBucket();
  const { t: tr } = useI18n();
  const E = tr.explore;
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
      {/* Hero */}
      {/* The blobs are clipped by their own layer, not the section, so the search dropdown can hang below the card. */}
      <section className="relative z-10 rounded-[32px] bg-night p-6 text-on-night sm:p-10">
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[32px]">
          <div className="sj-blob absolute -left-16 -top-24 h-72 w-72 rounded-full bg-[#f47230] opacity-40 blur-3xl" />
          <div className="sj-blob absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-[#00b894] opacity-30 blur-3xl [animation-delay:-6s]" />
          <div className="sj-blob absolute right-1/3 top-10 h-48 w-48 rounded-full bg-[#6a4ce2] opacity-35 blur-3xl [animation-delay:-3s]" />
        </div>
        <div className="relative grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <div className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffc861]">{E.kicker}</p>
            <h1 className="font-display text-4xl font-extrabold leading-[1.02] sm:text-6xl">
              {E.title}
              <br />
              <span className="text-gradient">{E.titleEm}</span>
            </h1>
            <p className="max-w-xl text-base opacity-85 sm:text-lg">
              {E.lede}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-3">
            {[
              { n: stats.states, l: E.stats[0] },
              { n: stats.uts, l: E.stats[1] },
              { n: stats.cities, l: E.stats[2] },
              { n: stats.liveCities, l: E.stats[3] },
            ].map((x) => (
              <div key={x.l} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur">
                <dd className="font-display text-4xl font-extrabold">
                  <CountUp to={x.n} />
                </dd>
                <dt className="text-xs font-semibold uppercase tracking-[0.1em] opacity-75">{x.l}</dt>
              </div>
            ))}
          </dl>
        </div>
        <div className="relative mt-8 max-w-2xl">
          <AtlasSearch states={states} onSelect={onSearch} />
        </div>
      </section>

      {/* Tabs */}
      <div role="tablist" aria-label={E.modes} className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {TABS.map((t) => {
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
              className={`press flex shrink-0 items-center gap-2 rounded-2xl border-2 px-4 py-2.5 text-left transition ${on ? "border-ink bg-ink text-paper shadow-[4px_4px_0_0_var(--color-auto)]" : "border-line bg-card hover:border-ink"}`}
            >
              <span aria-hidden className="text-xl">{TAB_EMOJI[t]}</span>
              <span>
                <span className="block text-sm font-extrabold leading-tight">
                  {E.tabs[t].label}
                  {t === "bucket" && bucket.ids.length ? <span className="ml-1.5 rounded-full bg-auto px-1.5 text-[11px] text-on-auto">{bucket.ids.length}</span> : null}
                </span>
                <span className={`block text-[11px] ${on ? "opacity-75" : "text-ink-soft"}`}>{E.tabs[t].hint}</span>
              </span>
            </button>
          );
        })}
      </div>

      <section role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} key={tab} className="sj-rise">
        {tab === "atlas" ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-bold uppercase tracking-[0.12em] text-ink-soft">{E.regions}</span>
              <button type="button" aria-pressed={region === null} onClick={() => setRegion(null)} className={`press rounded-full border-2 px-3 py-1 text-xs font-bold ${region === null ? "border-ink bg-ink text-paper" : "border-line bg-card"}`}>
                {E.all}
              </button>
              {REGIONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={region === r}
                  onClick={() => setRegion(region === r ? null : r)}
                  className={`press flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs font-bold ${region === r ? "border-ink" : "border-transparent"}`}
                  style={{ background: regionColor(r), color: regionInk(r) }}
                >
                  <span aria-hidden>{REGION_EMOJI[r]}</span>
                  {tr.names.regions[r] ?? REGION_LABEL[r]}
                </button>
              ))}
              <label className="ml-auto flex items-center gap-2 text-xs font-semibold text-ink-soft">
                {E.distancesFrom}
                <select value={home ? homeId : ""} onChange={(e) => setHomeId(e.target.value)} className="rounded-full border border-line bg-card px-3 py-1.5 text-xs font-bold text-ink">
                  <option value="">{E.pickHome}</option>
                  {LIVE.map((c) => (
                    <option key={c} value={c}>
                      {cityName(tr, c, CITY_INFO[c].label)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
              <div className="lg:sticky lg:top-24 lg:self-start">
                <TileMap states={states} selectedId={state.id} region={region} onSelect={(id) => { setSelected(id); sync("atlas", id); }} />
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
            onMove={(a, b) => bucket.move(bucket.ids.indexOf(savedCities[a].id), bucket.ids.indexOf(savedCities[b].id))} onRemove={bucket.remove} onClear={bucket.clear} onOpenState={openState} />
        )}
      </section>

      <p className="text-xs text-ink-soft">
        {E.footNote(stats.liveCities)}
        {E.atlasEnglish ? ` ${E.atlasEnglish}` : null}
      </p>
    </div>
  );
}
