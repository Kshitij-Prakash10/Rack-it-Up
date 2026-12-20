"use client";

import Link from "next/link";
import { useState } from "react";
import { destinationLinks } from "@/features/explore/destinations";
import { categoryLabel, destinationLabels } from "./destinationLabels";
import type { AtlasCity, AtlasState } from "@/features/explore/atlas";
import { citySlug, REGION_LABEL } from "@/features/explore/shared";
import { haversineKm } from "@/lib/geo/haversine";
import type { City } from "@/lib/schemas";
import { CITY_INFO } from "@/lib/seed/cities";
import { RegionIllustration } from "./RegionIllustration";
import { REGION_EMOJI, regionColor, regionInk } from "./regionStyle";
import { useI18n } from "@/i18n/client";
import { cityLabel } from "@/i18n/atlas/display";
import { cityName, stateName } from "@/i18n/names";

function Chips({ title, items, icon }: { title: string; items: string[]; icon: string }) {
  return (
    <div>
      <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">{title}</p>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((x) => (
          <li key={x} className="rounded-xl border border-line bg-paper px-2.5 py-1 text-xs font-semibold text-ink">
            <span aria-hidden className="mr-1">{icon}</span>
            {x}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Straight-line km from the chosen home city, rounded to 10 km (coordinates are approximate). */
function crowFlies(home: { lat: number; lon: number } | null, c: AtlasCity): number | null {
  if (!home) return null;
  const km = haversineKm(home, c);
  return km < 15 ? 0 : Math.round(km / 10) * 10;
}

const FILTERS = ["all", "plan", "transport", "heritage", "nature", "beach", "spiritual"] as const;
type Filter = (typeof FILTERS)[number];

export function StatePanel({ state, home, homeLabel, saved, onToggleSave }: {
  state: AtlasState;
  home: { lat: number; lon: number } | null;
  homeLabel: string | null;
  saved: (id: string) => boolean;
  onToggleSave: (id: string, name: string) => void;
}) {
  const s = state;
  const { t, locale } = useI18n();
  const L = destinationLabels[locale];
  const [filter, setFilter] = useState<Filter>("all");
  const P = t.explore.panel;
  const liveCities = Array.from(new Set(s.cities.map((c) => c.live).filter((c): c is City => c !== null)));
  const localizedState = stateName(t, s);
  const cities = s.cities
    .map((city) => {
      const id = `${s.id}/${citySlug(city.name)}`;
      return { destination: city, id, ...destinationLinks(id, city, t.planQuery) };
    })
    .filter((entry) => {
      if (filter === "all") return true;
      if (filter === "plan") return Boolean(entry.planHref);
      if (filter === "transport") return Boolean(entry.moveHref);
      return entry.route?.category === filter;
    });

  return (
    <article
      key={s.id}
      aria-labelledby="state-title"
      className="sj-rise overflow-hidden rounded-[20px] border border-line bg-card shadow-[0_24px_60px_-36px_rgba(30,21,55,0.4)]"
    >
      <header className="relative overflow-hidden p-5 sm:p-6" style={{ background: regionColor(s.region), color: regionInk(s.region) }}>
        <div aria-hidden className="pointer-events-none absolute -right-4 -top-6 select-none font-display text-[8.5rem] font-extrabold leading-none opacity-15">
          {s.code}
        </div>
        <div className="relative flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="rounded-xl bg-black/15 px-2.5 py-1">{s.type === "ut" ? t.names.ut : t.names.state}</span>
          <span className="rounded-xl bg-black/15 px-2.5 py-1">
            {REGION_EMOJI[s.region]} {t.names.regions[s.region] ?? REGION_LABEL[s.region]}
          </span>
          {liveCities.length ? (
            <span className="rounded-xl bg-white px-2.5 py-1 text-[#117045]">{P.ridesPriced}</span>
          ) : null}
        </div>
        <h2 id="state-title" className="relative mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">
          {localizedState}
        </h2>
        <p className="relative mt-1 max-w-prose text-[15px] font-semibold opacity-90">{s.tagline}</p>
      </header>

      <div className="space-y-6 p-5 sm:p-6">
        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-xl bg-paper p-3">
            <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">{P.capital}</dt>
            <dd className="mt-0.5 font-bold">{s.capital}</dd>
          </div>
          <div className="rounded-xl bg-paper p-3">
            <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">{P.bestTime}</dt>
            <dd className="mt-0.5 font-bold">{s.bestTime}</dd>
          </div>
          <div className="col-span-2 rounded-xl bg-paper p-3 sm:col-span-1">
            <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">{P.languages}</dt>
            <dd className="mt-0.5 font-bold">{s.languages.join(", ")}</dd>
          </div>
        </dl>

        <Chips title={P.famousFor} items={s.famousFor} icon="✨" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Chips title={P.eat} items={s.foods} icon="🍽️" />
          <Chips title={P.festivals} items={s.festivals} icon="🎉" />
        </div>

        <div className="flex gap-3 rounded-xl border border-auto-deep/30 bg-auto/15 p-3.5">
          <span aria-hidden className="text-xl">💡</span>
          <p className="text-sm leading-relaxed">
            <strong className="font-display font-extrabold">{P.didYouKnow}</strong> {s.funFact}
          </p>
        </div>
        {s.tip ? (
          <div className="flex gap-3 rounded-xl border border-metro/25 bg-metro-soft p-3.5">
            <span aria-hidden className="text-xl">🧭</span>
            <p className="text-sm leading-relaxed">
              <strong className="font-display font-extrabold">{P.beforeYouGo}</strong> {s.tip}
            </p>
          </div>
        ) : null}

        <section aria-labelledby="cities-title" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 id="cities-title" className="text-lg font-extrabold tabular-nums">
                {P.cities(cities.length)}
              </h3>
              {homeLabel ? <p className="text-xs text-ink-soft">{P.distances(homeLabel)}</p> : null}
            </div>
            <select
              aria-label={L.filter}
              value={filter}
              onChange={(e) => setFilter(e.target.value as Filter)}
              className="max-w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs font-bold text-ink focus-visible:outline-2 focus-visible:outline-metro"
            >
              {FILTERS.map((option) => (
                <option key={option} value={option}>
                  {option === "all" ? t.explore.all : L[option]}
                </option>
              ))}
            </select>
          </div>

          {cities.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line bg-paper p-4 text-sm text-ink-soft" role="status">
              {L.empty}
            </p>
          ) : null}

          <ul className="stagger grid gap-4 sm:grid-cols-2">
            {cities.map(({ destination: c, id, route, city, planHref, moveHref }) => {
              const km = crowFlies(home, c);
              const isSaved = saved(id);
              const name = cityLabel(c);
              const cat = categoryLabel(L, route?.category);
              const hasLiveTransport = Boolean(moveHref);

              return (
                <li
                  key={id}
                  id={id}
                  tabIndex={-1}
                  className="scroll-mt-24 group flex flex-col overflow-hidden rounded-[20px] border border-line bg-card transition-all motion-reduce:transition-none hover:-translate-y-0.5 hover:border-metro/50 hover:shadow-md motion-reduce:hover:translate-y-0"
                >
                  {/* Editorial region-themed SVG header */}
                  <div className="relative">
                    <RegionIllustration region={s.region} category={route?.category} className="h-24 w-full" />
                    <div className="pointer-events-none absolute inset-x-3 top-2.5 flex items-center justify-between gap-2">
                      <span className="truncate rounded-lg bg-black/50 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm">
                        {localizedState}
                      </span>
                      {cat ? (
                        <span className="shrink-0 rounded-lg bg-white/90 px-2 py-0.5 text-[10px] font-extrabold text-[#120d24]">
                          {cat}
                        </span>
                      ) : null}
                    </div>
                    <div className="pointer-events-none absolute bottom-2 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-semibold text-white/90">
                      <span className="truncate rounded-md bg-black/45 px-2 py-0.5 backdrop-blur-sm">
                        {L.bestSeasonLabel}: {s.bestTime}
                      </span>
                    </div>
                  </div>

                  {/* Card body */}
                  <div className="flex flex-1 flex-col gap-3 p-4">
                    <div>
                      <h4 className="font-display text-lg font-extrabold leading-tight text-ink">{name}</h4>
                      <p className="mt-1 text-xs leading-relaxed text-ink-soft">{c.blurb}</p>
                    </div>

                    {/* Availability & distance badges */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {hasLiveTransport ? (
                        <span className="rounded-full bg-leaf-soft px-2.5 py-0.5 font-bold text-leaf">
                          {L.transport}
                        </span>
                      ) : (
                        <span className="rounded-full bg-paper px-2.5 py-0.5 font-semibold text-ink-soft ring-1 ring-line">
                          {L.discovery}
                        </span>
                      )}
                      {planHref ? (
                        <span className="rounded-full bg-metro-soft px-2.5 py-0.5 font-bold text-metro">
                          {L.plan}
                        </span>
                      ) : null}
                      {km !== null ? (
                        <span className="rounded-full bg-paper px-2.5 py-0.5 font-semibold tabular-nums text-ink-soft ring-1 ring-line">
                          {km === 0 ? P.inHome(homeLabel ?? "") : `≈ ${km.toLocaleString("en-IN")} km`}
                        </span>
                      ) : null}
                    </div>

                    {route ? (
                      <div className="rounded-xl bg-paper p-2.5 text-xs text-ink-soft">
                        {route.toName !== c.name ? <p className="font-bold text-ink">{route.toName}</p> : null}
                        <p>{L.region}: {cityName(t, route.city, CITY_INFO[route.city].label)}</p>
                        <p>{L.suggestedFrom}: {route.fromName}</p>
                      </div>
                    ) : null}

                    {/* Exact handoffs */}
                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                      {city && planHref ? (
                        <Link
                          href={planHref}
                          aria-label={`${L.planDestination} · ${name}`}
                          className="press inline-flex items-center justify-center rounded-xl bg-metro px-3 py-2 text-xs font-bold text-white transition hover:opacity-95"
                        >
                          {L.planDestination}
                        </Link>
                      ) : null}
                      {city && moveHref ? (
                        <Link
                          href={moveHref}
                          aria-label={`${L.findRide} · ${name}`}
                          className="press inline-flex items-center justify-center rounded-xl border border-line bg-paper px-3 py-2 text-xs font-bold text-ink transition hover:border-metro hover:text-metro"
                        >
                          {L.findRide}
                        </Link>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => onToggleSave(id, name)}
                        aria-pressed={isSaved}
                        aria-label={isSaved ? P.removeSave(name) : P.save(name)}
                        className={`press inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                          isSaved
                            ? "border-[#c7387f] bg-[#c7387f] text-white"
                            : "border-line bg-paper text-ink-soft hover:border-[#c7387f] hover:text-ink"
                        }`}
                      >
                        <span aria-hidden>{isSaved ? "♥" : "♡"}</span>
                        <span>{isSaved ? L.savedInBucket : L.saveToBucket}</span>
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </article>
  );
}
