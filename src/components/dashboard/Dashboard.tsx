"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { AtlasState } from "@/features/explore/atlas";
import { passportBadges } from "@/features/explore/passport";
import { inSeason, MONTH_NAMES } from "@/features/explore/seasons";
import { flattenCities, REGION_LABEL, REGIONS } from "@/features/explore/shared";
import type { City } from "@/lib/schemas";
import { CITY_INFO } from "@/lib/seed/cities";
import { useI18n } from "@/i18n/client";
import { atlasEn, cityLabel as atlasCityLabel } from "@/i18n/atlas/display";
import type { Messages } from "@/i18n/messages";
import { cityName, stateName } from "@/i18n/names";
import { regionColor, regionInk, REGION_EMOJI } from "../explore/regionStyle";
import { isNumber, isString, isStringArray, useBucket, useStored } from "../explore/useStored";
import { CountUp } from "../motion/CountUp";
import { TiltCard } from "../motion/TiltCard";
import { isTripList, useSession, type Trip } from "../site/SessionProvider";

const EMPTY: string[] = [];
const NO_TRIPS: Trip[] = [];

const TOOLS = [
  { href: "/plan", emoji: "📝", accent: "var(--color-auto)" },
  { href: "/move", emoji: "🚇", accent: "var(--color-metro)" },
  { href: "/match", emoji: "🤝", accent: "var(--color-leaf)" },
  { href: "/explore", emoji: "🗺️", accent: "var(--rg-south)" },
  { href: "/seasons", emoji: "🌦️", accent: "var(--rg-north)" },
  { href: "/passport", emoji: "🛂", accent: "var(--rg-islands)" },
  { href: "/packing", emoji: "🎒", accent: "var(--rg-central)" },
  { href: "/explore?tab=quiz", emoji: "🧠", accent: "var(--rg-east)" },
] as const;

function Ring({ value, max, label, aria }: { value: number; max: number; label: string; aria: Messages["dashboard"]["ringLabel"] }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const pct = max ? value / max : 0;
  return (
    <svg viewBox="0 0 84 84" className="h-24 w-24 -rotate-90" role="img" aria-label={aria(label, value, max)}>
      <circle cx="42" cy="42" r={r} fill="none" stroke="var(--color-line)" strokeWidth="9" />
      <circle cx="42" cy="42" r={r} fill="none" stroke="url(#ring)" strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} className="transition-[stroke-dashoffset] duration-1000" />
      <defs>
        <linearGradient id="ring" x1="0" x2="1">
          <stop offset="0" stopColor="var(--color-metro)" />
          <stop offset="1" stopColor="#a77de0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function greeting(d: Messages["dashboard"]): string {
  const h = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));
  return h < 12 ? d.morning : h < 17 ? d.afternoon : d.evening;
}

export function Dashboard({ states, month, dayOfYear, name }: { states: AtlasState[]; month: number; dayOfYear: number; name: string | null }) {
  const { me, syncing } = useSession();
  const { t } = useI18n();
  const D = t.dashboard;
  const monthName = t.names.months[month] ?? MONTH_NAMES[month];
  const cityLabel = (c: string) => (CITY_INFO[c as City] ? cityName(t, c, CITY_INFO[c as City].label) : c);
  const bucket = useBucket();
  const [visited] = useStored<string[]>("sj_visited", EMPTY, isStringArray);
  const [quizBest] = useStored<number>("sj_quiz_best", 0, isNumber);
  const [home] = useStored<string>("sj_home_city", "", isString);
  const [trips, setTrips] = useStored<Trip[]>("sj_trips", NO_TRIPS, isTripList);

  const cities = useMemo(() => flattenCities(states), [states]);
  const byId = useMemo(() => new Map(cities.map((c) => [c.id, c])), [cities]);
  const saved = bucket.ids.map((id) => byId.get(id)).filter((c): c is NonNullable<typeof c> => Boolean(c));
  const badges = passportBadges(states, visited);
  const earned = badges.filter((b) => b.earned);
  // Season maths reads the English best-time strings; show the (possibly translated) states.
  const seasonIds = new Set(inSeason(states.map((s) => ({ ...s, bestTime: atlasEn(s).bestTime })), month).map((s) => s.id));
  const season = states.filter((s) => seasonIds.has(s.id));
  const picks = [...season].sort((a, b) => Number(b.cities.some((c) => c.live)) - Number(a.cities.some((c) => c.live))).slice(0, 8);
  // A different idea each day, same for everyone that day.
  const idea = cities[dayOfYear % cities.length];
  const visitedSet = new Set(visited);
  const signedIn = me?.signedIn ?? Boolean(name);
  const who = name ?? me?.user?.displayName ?? me?.user?.username ?? null;

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[32px] bg-night p-6 text-on-night sm:p-9">
        <div aria-hidden className="sj-blob -right-16 -top-24 h-72 w-72 bg-metro" />
        <div aria-hidden className="sj-blob -bottom-24 left-10 h-72 w-72 bg-[#a77de0] [animation-delay:-6s]" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffc861]">{D.kicker(monthName)}</p>
            <h1 suppressHydrationWarning className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">
              {greeting(D)}, <span className="text-gradient">{who ?? D.traveller}</span> 👋
            </h1>
            <p className="max-w-xl opacity-85">{D.lede}{signedIn ? D.ledeSynced : D.ledeLocal}</p>
          </div>
          {signedIn ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold ring-1 ring-white/20">
              <span aria-hidden className="sj-live-dot h-2 w-2 rounded-full bg-[#a77de0]" /> {syncing ? D.syncing : D.synced}
            </span>
          ) : (
            <div className="flex gap-2">
              <Link href="/signup" className="press rounded-full bg-auto px-4 py-2 text-sm font-extrabold text-on-auto">{D.createAccount}</Link>
              <Link href="/login" className="press rounded-full bg-white/10 px-4 py-2 text-sm font-bold ring-1 ring-white/25">{D.signIn}</Link>
            </div>
          )}
        </div>
      </section>

      {/* Stats */}
      <section aria-label={D.yourStats} className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="flex flex-col items-start gap-3 rounded-[22px] border border-line bg-card p-4 sm:flex-row sm:items-center">
          <div className="relative grid place-items-center">
            <Ring value={visitedSet.size} max={states.length} label={D.statesVisited} aria={D.ringLabel} />
            <span className="absolute font-display text-lg font-extrabold">{Math.round((visitedSet.size / states.length) * 100)}%</span>
          </div>
          <div>
            <p className="font-display text-3xl font-extrabold"><CountUp to={visitedSet.size} /><span className="text-base text-ink-soft">/{states.length}</span></p>
            <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">{D.statesVisited}</p>
          </div>
        </div>
        {[
          { n: bucket.ids.length, l: D.bucket, e: "🧳", href: "/explore?tab=bucket" },
          { n: earned.length, l: D.badgesOf(badges.length), e: "🏅", href: "/passport" },
          { n: quizBest, l: D.quizBest, e: "🧠", href: "/explore?tab=quiz" },
        ].map((x) => (
          <Link key={x.l} href={x.href} className="press group rounded-[22px] border border-line bg-card p-4 hover:border-ink">
            <span aria-hidden className="text-2xl transition-transform group-hover:scale-125">{x.e}</span>
            <p className="mt-1 font-display text-3xl font-extrabold"><CountUp to={x.n} /></p>
            <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">{x.l}</p>
          </Link>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
        {/* In season */}
        <section className="space-y-3">
          <div className="flex items-end justify-between">
            <h2 className="font-display text-2xl font-extrabold">{D.greatIn(monthName)}</h2>
            <Link href="/seasons" className="text-sm font-bold text-metro hover:underline">{D.allMonths}</Link>
          </div>
          <ul className="stagger grid grid-cols-1 gap-2 sm:grid-cols-2">
            {picks.map((s) => (
              <li key={s.id}>
                <Link href={`/explore?state=${s.id}`} className="press flex items-center gap-3 rounded-2xl border border-line bg-card p-3 hover:border-ink">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl font-display text-sm font-extrabold" style={{ background: regionColor(s.region), color: regionInk(s.region) }}>
                    {s.code}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{stateName(t, s)} {visitedSet.has(s.id) ? <span title={D.visited}>🛂</span> : null}</span>
                    <span className="block truncate text-xs text-ink-soft">{s.tagline}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Idea of the day */}
        <section className="space-y-3">
          <h2 className="font-display text-2xl font-extrabold">{D.idea}</h2>
          {idea ? (
            <TiltCard className="rounded-[24px]">
              <div className="overflow-hidden rounded-[24px] border border-line bg-card shadow-[var(--sj-lift)]">
                <div className="p-5" style={{ background: regionColor(idea.region), color: regionInk(idea.region) }}>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] opacity-85">{REGION_EMOJI[idea.region]} {t.names.states[idea.stateId] ?? idea.stateName}</p>
                  <p className="font-display text-3xl font-extrabold">{atlasCityLabel(idea)}</p>
                </div>
                <div className="space-y-3 p-5">
                  <p className="font-semibold">{idea.blurb}</p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => bucket.toggle(idea.id)} aria-pressed={bucket.has(idea.id)} className="press rounded-full border border-line px-4 py-2 text-sm font-bold hover:border-ink">
                      {bucket.has(idea.id) ? D.saved : D.save}
                    </button>
                    {idea.live ? (
                      <Link href={`/plan?q=${encodeURIComponent(t.planQuery(CITY_INFO[idea.live as City].label))}`} className="press rounded-full bg-ink px-4 py-2 text-sm font-bold text-paper">{D.planIt}</Link>
                    ) : (
                      <Link href={`/explore?state=${idea.stateId}`} className="press rounded-full bg-ink px-4 py-2 text-sm font-bold text-paper">{D.exploreState(t.names.states[idea.stateId] ?? idea.stateName)}</Link>
                    )}
                  </div>
                </div>
              </div>
            </TiltCard>
          ) : null}
        </section>
      </div>

      {/* Saved trips */}
      <section className="space-y-3">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-2xl font-extrabold">{D.savedTrips}</h2>
          <Link href="/plan" className="text-sm font-bold text-metro hover:underline">{D.planNew}</Link>
        </div>
        {trips.length ? (
          <ul className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {trips.map((trip) => (
              <li key={trip.id} className="flex flex-col rounded-2xl border border-line bg-card p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-metro">{D.tripMeta(cityLabel(trip.city), trip.days)}</p>
                <p className="mt-1 line-clamp-2 flex-1 font-semibold">“{trip.q}”</p>
                <p className="mt-2 text-sm text-ink-soft">{D.tripCost(trip.totalInr.toLocaleString("en-IN"), trip.budgetInr ? trip.budgetInr.toLocaleString("en-IN") : null)}</p>
                <div className="mt-3 flex gap-2">
                  <Link href={`/plan?q=${encodeURIComponent(trip.q)}`} className="press rounded-full bg-ink px-3 py-1.5 text-xs font-bold text-paper">{D.openPlan}</Link>
                  <button type="button" onClick={() => setTrips(trips.filter((x) => x.id !== trip.id))} className="press rounded-full border border-line px-3 py-1.5 text-xs font-bold hover:border-signal" aria-label={D.removeTrip(trip.q)}>{D.remove}</button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-line p-5 text-sm text-ink-soft">{D.noTrips} <strong>{D.noTripsSave}</strong> {D.noTripsEnd(signedIn)}</p>
        )}
      </section>

      {/* Tools */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-extrabold">{D.everything}</h2>
        <ul className="stagger grid grid-cols-2 gap-3 md:grid-cols-4">
          {TOOLS.map((tool, i) => (
            <li key={tool.href}>
              <Link href={tool.href} className="press group flex h-full flex-col rounded-2xl border border-line bg-card p-4 shadow-[var(--sj-lift)] transition hover:-translate-y-1" style={{ boxShadow: `4px 4px 0 0 ${tool.accent}` }}>
                <span aria-hidden className="text-3xl transition-transform group-hover:-rotate-12 group-hover:scale-125">{tool.emoji}</span>
                <span className="mt-2 font-display font-extrabold">{D.tools[i]?.title}</span>
                <span className="text-xs text-ink-soft">{D.tools[i]?.body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Bucket preview */}
        <section className="space-y-3 rounded-[24px] border border-line bg-card p-5">
          <div className="flex items-end justify-between">
            <h2 className="font-display text-xl font-extrabold">{D.bucketTitle}</h2>
            <Link href="/explore?tab=bucket" className="text-sm font-bold text-metro hover:underline">{D.rank}</Link>
          </div>
          {saved.length ? (
            <ol className="space-y-1.5">
              {saved.slice(0, 6).map((c, i) => (
                <li key={c.id} className="flex items-center gap-3 rounded-xl bg-paper px-3 py-2">
                  <span className="grid h-7 w-7 place-items-center rounded-lg font-display text-xs font-extrabold" style={{ background: regionColor(c.region), color: regionInk(c.region) }}>{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{atlasCityLabel(c)} <span className="text-xs text-ink-soft">· {t.names.states[c.stateId] ?? c.stateName}</span></span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-ink-soft">{D.nothingSaved} <Link href="/explore?tab=swipe" className="font-bold text-metro">{D.swipeSome}</Link></p>
          )}
        </section>

        {/* Region progress */}
        <section className="space-y-3 rounded-[24px] border border-line bg-card p-5">
          <div className="flex items-end justify-between">
            <h2 className="font-display text-xl font-extrabold">{D.byRegion}</h2>
            <Link href="/passport" className="text-sm font-bold text-metro hover:underline">{D.stampMore}</Link>
          </div>
          <ul className="space-y-2">
            {REGIONS.map((r) => {
              const all = states.filter((s) => s.region === r);
              const have = all.filter((s) => visitedSet.has(s.id)).length;
              return (
                <li key={r} className="grid grid-cols-[110px_1fr_auto] items-center gap-3 text-sm">
                  <span className="font-semibold">{REGION_EMOJI[r]} {t.names.regions[r] ?? REGION_LABEL[r]}</span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-line">
                    <span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${(have / all.length) * 100}%`, background: regionColor(r) }} />
                  </span>
                  <span className="tabular-nums text-xs font-bold text-ink-soft">{have}/{all.length}</span>
                </li>
              );
            })}
          </ul>
          {home ? <p className="text-xs text-ink-soft">{D.homeCity(cityLabel(home))}</p> : null}
        </section>
      </div>
    </div>
  );
}
