"use client";

import Link from "next/link";
import { useState } from "react";
import { destinationLinks } from "@/features/explore/destinations";
import { destinationLabels } from "./destinationLabels";
import type { AtlasCity, AtlasState } from "@/features/explore/atlas";
import { citySlug, REGION_LABEL } from "@/features/explore/shared";
import { haversineKm } from "@/lib/geo/haversine";
import type { City } from "@/lib/schemas";
import { CITY_INFO } from "@/lib/seed/cities";
import { REGION_EMOJI, regionColor, regionInk } from "./regionStyle";
import { useI18n } from "@/i18n/client";
import { cityLabel } from "@/i18n/atlas/display";
import { cityName, stateName } from "@/i18n/names";

function Chips({ title, items, icon }: { title: string; items: string[]; icon: string }) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">{title}</p>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((x) => (
          <li key={x} className="rounded-full border border-line bg-paper px-2.5 py-1 text-xs font-semibold text-ink">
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
  const cities = s.cities.map((city) => {
    const id = `${s.id}/${citySlug(city.name)}`;
    return { destination: city, id, ...destinationLinks(id, city, t.planQuery) };
  }).filter((entry) => {
    if (filter === "all") return true;
    if (filter === "plan") return Boolean(entry.planHref);
    if (filter === "transport") return Boolean(entry.moveHref);
    return entry.route?.category === filter;
  });
  return (
    <article key={s.id} aria-labelledby="state-title" className="sj-rise overflow-hidden rounded-[24px] border border-line bg-card shadow-[0_24px_60px_-36px_rgba(30,21,55,0.45)]">
      <header className="relative overflow-hidden p-5 sm:p-6" style={{ background: regionColor(s.region), color: regionInk(s.region) }}>
        <div aria-hidden className="pointer-events-none absolute -right-6 -top-8 select-none font-display text-[9rem] font-extrabold leading-none opacity-15">
          {s.code}
        </div>
        <div className="relative flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="rounded-full bg-black/15 px-2.5 py-1">{s.type === "ut" ? t.names.ut : t.names.state}</span>
          <span className="rounded-full bg-black/15 px-2.5 py-1">
            {REGION_EMOJI[s.region]} {t.names.regions[s.region] ?? REGION_LABEL[s.region]}
          </span>
          {liveCities.length ? <span className="rounded-full bg-white px-2.5 py-1 text-[#176b3b]">{P.ridesPriced}</span> : null}
        </div>
        <h2 id="state-title" className="relative mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">
          {stateName(t, s)}
        </h2>
        <p className="relative mt-1 max-w-prose text-[15px] font-semibold opacity-90">{s.tagline}</p>
      </header>

      <div className="space-y-5 p-5 sm:p-6">
        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-2xl bg-paper p-3">
            <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">{P.capital}</dt>
            <dd className="mt-0.5 font-bold">{s.capital}</dd>
          </div>
          <div className="rounded-2xl bg-paper p-3">
            <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">{P.bestTime}</dt>
            <dd className="mt-0.5 font-bold">{s.bestTime}</dd>
          </div>
          <div className="col-span-2 rounded-2xl bg-paper p-3 sm:col-span-1">
            <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">{P.languages}</dt>
            <dd className="mt-0.5 font-bold">{s.languages.join(", ")}</dd>
          </div>
        </dl>

        <Chips title={P.famousFor} items={s.famousFor} icon="✨" />
        <div className="grid gap-5 sm:grid-cols-2">
          <Chips title={P.eat} items={s.foods} icon="🍽️" />
          <Chips title={P.festivals} items={s.festivals} icon="🎉" />
        </div>

        <div className="flex gap-3 rounded-2xl border border-auto-deep/30 bg-auto/15 p-3.5">
          <span aria-hidden className="text-2xl">💡</span>
          <p className="text-sm leading-relaxed">
            <strong className="font-display font-extrabold">{P.didYouKnow}</strong> {s.funFact}
          </p>
        </div>
        {s.tip ? (
          <div className="flex gap-3 rounded-2xl border border-metro/25 bg-metro-soft p-3.5">
            <span aria-hidden className="text-2xl">🧭</span>
            <p className="text-sm leading-relaxed">
              <strong className="font-display font-extrabold">{P.beforeYouGo}</strong> {s.tip}
            </p>
          </div>
        ) : null}

        <section aria-labelledby="cities-title">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h3 id="cities-title" className="text-lg font-extrabold">
              {P.cities(cities.length)}
            </h3>
            {homeLabel ? <span className="text-xs text-ink-soft">{P.distances(homeLabel)}</span> : null}
          </div>
          <select aria-label={L.filter} value={filter} onChange={(e) => setFilter(e.target.value as Filter)} className="mb-3 max-w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink">
            {FILTERS.map((option) => (
              <option key={option} value={option}>{option === "all" ? t.explore.all : L[option]}</option>
            ))}
          </select>
          {cities.length === 0 ? <p className="text-sm text-ink-soft" role="status">{L.empty}</p> : null}
          <ul className="stagger grid gap-2.5 sm:grid-cols-2">
            {cities.map(({ destination: c, id, route, city, planHref, moveHref }) => {
              const km = crowFlies(home, c);
              const isSaved = saved(id);
              return (
                <li key={id} id={id} tabIndex={-1} className="scroll-mt-24 group relative flex flex-col rounded-2xl border border-line bg-paper/60 p-3.5 transition-all hover:-translate-y-0.5 hover:border-metro/50 hover:bg-card hover:shadow-md">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-display text-base font-extrabold leading-tight">{cityLabel(c)}</p>
                      <p className="mt-0.5 text-xs text-ink-soft">{c.blurb}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleSave(id, cityLabel(c))}
                      aria-pressed={isSaved}
                      aria-label={isSaved ? P.removeSave(cityLabel(c)) : P.save(cityLabel(c))}
                      className={`press grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 text-base transition-colors ${
                        isSaved ? "border-[#e0569b] bg-[#e0569b] text-white" : "border-line bg-card text-ink-soft hover:border-[#e0569b] hover:text-[#e0569b]"
                      }`}
                    >
                      {isSaved ? "♥" : "♡"}
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                    {km !== null ? (
                      <span className="rounded-full bg-card px-2 py-0.5 font-semibold text-ink-soft ring-1 ring-line">
                        {km === 0 ? P.inHome(homeLabel ?? "") : `≈ ${km.toLocaleString("en-IN")} km`}
                      </span>
                    ) : null}
                    {planHref ? <span className="rounded-full bg-leaf-soft px-2 py-0.5 font-bold text-leaf">{L.plan}</span> : null}
                    {moveHref ? <span className="rounded-full bg-leaf-soft px-2 py-0.5 font-bold text-leaf">{L.transport}</span> : null}
                    {!city ? <span className="rounded-full bg-card px-2 py-0.5 font-semibold text-ink-soft">{L.discovery}</span> : null}
                  </div>
                  {route ? (
                    <div className="mt-2 space-y-1 text-xs text-ink-soft">
                      {route.toName !== c.name ? <p className="font-semibold text-ink">{route.toName}</p> : null}
                      <p>{L.region} · {cityName(t, route.city, CITY_INFO[route.city].label)}</p>
                      <p>{L.suggestedFrom} · {route.fromName}</p>
                    </div>
                  ) : null}
                  {city ? <div className="mt-2 flex flex-wrap gap-x-4 text-sm">
                    {planHref ? <Link href={planHref} aria-label={`${P.plan} · ${cityLabel(c)}`} className="py-1 font-bold text-metro hover:underline">{P.plan}</Link> : null}
                    {moveHref ? <Link href={moveHref} aria-label={`${P.rides} · ${cityLabel(c)}`} className="py-1 font-bold text-metro hover:underline">{P.rides}</Link> : null}
                  </div> : null}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </article>
  );
}
