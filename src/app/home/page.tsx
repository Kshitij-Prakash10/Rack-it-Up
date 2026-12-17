import Link from "next/link";
import { LandingPrompt } from "@/components/LandingPrompt";
import { seedCoverage } from "@/components/home/coverage";
import { ExamplePrompts } from "@/components/home/ExamplePrompts";
import { HowItWorks, Modules, Referee } from "@/components/home/LandingSections";
import { HeroRefereeCard } from "@/components/home/HeroRefereeCard";
import { buildHeroScenarios } from "@/components/home/heroScenarios";
import { getMessages } from "@/i18n/server";
import { DepartureBoard, type BoardRow } from "@/components/travel/DepartureBoard";
import { RouteRibbon } from "@/components/travel/RouteRibbon";
import { cityName } from "@/i18n/names";
import { cityLabel } from "@/lib/seed/cities";
import { getLandmarks, getPlaces } from "@/lib/seed/load";

export default async function Home() {
  const [{ t }, scenarios] = await Promise.all([getMessages(), buildHeroScenarios()]);
  const h = t.home;
  const coverage = seedCoverage();
  const s = h.sample;
  const stops = (["delhi", "jaipur", "agra", "varanasi"] as const).map((c) => cityName(t, c, cityLabel(c)));
  const board: BoardRow[] = coverage.plan.map((c) => ({
    id: c,
    name: cityName(t, c, cityLabel(c)),
    landmarks: getLandmarks(c).length,
    places: getPlaces(c).length,
    move: coverage.move.includes(c),
    match: coverage.match.includes(c),
  }));

  return (
    <div className="space-y-14 pb-4">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden rounded-[28px] border border-[var(--line-soft)] bg-card p-6 shadow-[var(--lift-soft)] sm:p-10">
        {/* Sunrise wash: drifts once on load, static under reduced motion. */}
        <div aria-hidden className="sj-sunrise pointer-events-none absolute -left-24 -top-28 h-[360px] w-[460px] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-auto)_50%,transparent),transparent)] opacity-70 blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute -right-28 top-10 h-[340px] w-[400px] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-metro)_32%,transparent),transparent)] opacity-70 blur-2xl" />

        <div className="relative z-10 grid gap-8 lg:grid-cols-[1.24fr_0.96fr] lg:items-center">
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-leaf/25 bg-leaf-soft px-3 py-1 text-xs font-bold text-leaf">
                <span aria-hidden className="sj-live-dot h-2 w-2 rounded-full bg-leaf" />
                {h.badge(coverage.plan.length)}
              </span>
              <span className="inline-flex items-center rounded-full border border-line bg-paper px-3 py-1 text-xs font-semibold text-ink-soft">
                {h.tagline}
              </span>
            </div>

            <h1 className="font-display text-[clamp(2.45rem,7vw,4.35rem)] font-extrabold leading-[0.96] tracking-tight text-ink">
              {h.title}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
              {h.lede}
            </p>

            <div className="mt-6">
              <LandingPrompt />
            </div>

            <ExamplePrompts m={h.examples} />

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-ink-soft">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="h-2 w-2 rounded-full bg-auto" />
                {h.chips.commission}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="h-2 w-2 rounded-full bg-metro" />
                {h.chips.night}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="h-2 w-2 rounded-full bg-leaf" />
                {h.chips.co2}
              </span>
              <a
                href="#how-it-works"
                className="text-metro underline decoration-metro/35 underline-offset-4 hover:decoration-metro"
              >
                {h.seeHow}
              </a>
            </div>
          </div>

          {/* Interactive referee card backed by real cached-OSRM scoring */}
          <HeroRefereeCard
            scenarios={scenarios}
            routeLabel={s.route}
            tryMoveLabel={s.tryMove}
            bestLabel={s.best}
            estLabel={t.common.est}
          />
        </div>
        <div className="relative -mx-6 -mb-6 mt-6 sm:-mx-10 sm:-mb-10">
          <RouteRibbon stops={stops} label={t.travel.routeLabel} />
        </div>
      </section>

      {/* 2. DEPARTURES BOARD (merged with honest coverage scope) */}
      <DepartureBoard rows={board} matchCities={coverage.match.length} />

      {/* Scroll-driven metro route line in left gutter on desktop */}
      <div className="relative space-y-14 lg:pl-8">
        <div aria-hidden className="pointer-events-none absolute bottom-10 left-2 top-3 hidden w-[3px] rounded-full bg-metro/15 lg:block">
          <div className="sj-scroll-track h-full w-full rounded-full bg-metro" />
        </div>

        <HowItWorks t={t} rail />
        <Modules t={t} rail />
        <Referee t={t} rail />
      </div>

      {/* 6. BOTTOM CTA BANNER */}
      <section className="flex flex-col items-start justify-between gap-5 rounded-[24px] border border-metro/25 bg-gradient-to-r from-metro-soft via-card to-leaf-soft/60 px-6 py-7 shadow-[var(--lift-soft)] sm:flex-row sm:items-center sm:px-9">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
            {h.ctaTitle}
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            {h.ctaBody}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/plan"
            className="press rounded-full bg-metro px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-night"
          >
            {h.signup}
          </Link>
        </div>
      </section>
    </div>
  );
}
