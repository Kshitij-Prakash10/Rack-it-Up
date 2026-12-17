import Link from "next/link";
import { LandingPrompt } from "@/components/LandingPrompt";
import { seedCoverage } from "@/components/home/coverage";
import { ExamplePrompts } from "@/components/home/ExamplePrompts";
import { HeroRefereeCard } from "@/components/home/HeroRefereeCard";
import { buildHeroScenarios } from "@/components/home/heroScenarios";
import { getMessages } from "@/i18n/server";
import { DepartureBoard, type BoardRow } from "@/components/travel/DepartureBoard";
import { RouteRibbon } from "@/components/travel/RouteRibbon";
import { cityName } from "@/i18n/names";
import { cityLabel } from "@/lib/seed/cities";
import { getLandmarks, getPlaces } from "@/lib/seed/load";

const STEP_STYLES = [
  { accent: "bg-auto text-on-auto", ring: "border-[var(--line-soft)]" },
  { accent: "bg-metro text-white", ring: "border-[var(--line-soft)]" },
  { accent: "bg-night text-on-night", ring: "border-[var(--line-soft)]" },
  { accent: "bg-leaf text-white", ring: "border-[var(--line-soft)]" },
] as const;

const MODULES = [
  { key: "plan", href: "/plan", dot: "bg-auto", topBar: "bg-auto", linkClass: "text-ink hover:text-metro" },
  { key: "move", href: "/move", dot: "bg-metro", topBar: "bg-metro", linkClass: "text-metro hover:text-ink" },
  { key: "match", href: "/match", dot: "bg-leaf", topBar: "bg-leaf", linkClass: "text-leaf hover:text-ink" },
] as const;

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

        {/* 3. HOW IT WORKS — 4-STEP BRIEF (horizontal swipe on mobile) */}
        <section id="how-it-works" aria-labelledby="how-heading" className="relative scroll-mt-20">
          <span aria-hidden className="absolute -left-[30px] top-3 hidden h-3.5 w-3.5 rounded-full border-[3px] border-metro bg-auto lg:block" />
          <div className="sj-station-reveal mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="how-heading"
                className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl"
              >
                {h.howTitle}
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-ink-soft">
              {h.howBody}
            </p>
          </div>

          <div className="relative">
            <div
              aria-hidden
              className="pointer-events-none absolute left-10 right-10 top-7 hidden h-[3px] rounded-full bg-metro/20 lg:block"
            />

            <ol className="-mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
              {h.steps.map((step, i) => (
                <li
                  key={i}
                  className={`relative flex w-[78vw] max-w-[280px] shrink-0 snap-start flex-col rounded-[20px] border bg-card p-5 shadow-[var(--lift-soft)] transition-transform hover:-translate-y-0.5 sm:w-auto sm:max-w-none ${STEP_STYLES[i % STEP_STYLES.length].ring}`}
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span
                      className={`relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full font-display text-sm font-extrabold shadow-sm ${STEP_STYLES[i % STEP_STYLES.length].accent}`}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="rounded-full bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink-soft">
                      {step.tag}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-extrabold leading-snug text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{step.brief}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-metro/20 bg-metro-soft/65 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm leading-relaxed text-ink">
              <strong className="font-display font-extrabold text-metro">{h.inShortLabel}</strong>{" "}
              {h.inShort}
            </p>
            <Link
              href="/plan"
              className="press inline-flex shrink-0 items-center justify-center rounded-full bg-night px-4 py-2 text-xs font-bold text-on-night transition-colors hover:bg-metro"
            >
              {h.trySample}
            </Link>
          </div>
        </section>

        {/* 4. CORE MODULES: PLAN → MOVE → MATCH */}
        <section aria-labelledby="modules-heading" className="relative">
          <span aria-hidden className="absolute -left-[30px] top-3 hidden h-3.5 w-3.5 rounded-full border-[3px] border-metro bg-card lg:block" />
          <div className="sj-station-reveal mb-6">
            <h2
              id="modules-heading"
              className="font-display text-3xl font-extrabold tracking-tight text-ink"
            >
              {t.nav.plan} → {t.nav.move} → {t.nav.match}
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {MODULES.map((m, i) => (
              <Link
                key={m.href}
                href={m.href}
                className="group relative flex h-full flex-col overflow-hidden rounded-[20px] border border-[var(--line-soft)] bg-card shadow-[var(--lift-soft)] transition-all hover:-translate-y-0.5 hover:border-ink/60"
              >
                <div aria-hidden className={`h-1.5 w-full ${m.topBar}`} />
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink-soft">
                      <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${m.dot}`} />
                      {`0${i + 1} · ${t.nav[m.key]}`}
                    </span>
                    <span className="rounded-full bg-paper px-2.5 py-0.5 text-[11px] font-semibold text-ink-soft">
                      {h.modules[m.key].stat}
                    </span>
                  </div>

                  <h3 className="font-display mt-4 text-2xl font-extrabold text-ink">
                    {t.nav[m.key]}
                  </h3>
                  <p className="mt-1.5 text-sm font-semibold leading-snug text-ink/90">
                    {h.stops[m.key].line}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">
                    {h.stops[m.key].body}
                  </p>

                  <ul className="mt-4 space-y-1.5 border-t border-line pt-4 text-xs font-medium text-ink-soft">
                    {h.modules[m.key].bullets.map((b) => (
                      <li key={b} className="flex items-center gap-2">
                        <span aria-hidden className="font-bold text-leaf">
                          ✓
                        </span>
                        {b}
                      </li>
                    ))}
                  </ul>

                  <span
                    className={`mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-bold underline-offset-4 group-hover:underline ${m.linkClass}`}
                  >
                    {h.open(t.nav[m.key])} <span aria-hidden>→</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 5. TRUST / REFEREE SECTION */}
        <section className="relative grid gap-8 rounded-[28px] bg-night px-6 py-8 text-on-night sm:px-10 sm:py-10 lg:grid-cols-[1.1fr_1.1fr] lg:items-center">
          <span aria-hidden className="absolute -left-[30px] top-10 hidden h-3.5 w-3.5 rounded-full border-[3px] border-metro bg-leaf lg:block" />
          <div className="sj-station-reveal">
            <h2 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">
              {h.refereeTitle}
            </h2>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-on-night/75">
              {h.refereeBody}{" "}
              <span className="rounded bg-auto px-1 text-on-auto">{t.common.est}</span>
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/move"
                className="press rounded-full bg-auto px-5 py-2.5 text-sm font-bold text-on-auto"
              >
                {h.compareNow}
              </Link>
              <Link
                href="/match"
                className="press rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-bold text-on-night transition-colors hover:bg-white/20"
              >
                {h.exploreMatch}
              </Link>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {h.pillars.map((pillar) => (
              <div
                key={pillar.title}
                className="rounded-2xl border border-white/12 bg-white/[0.06] p-4"
              >
                <p className="font-display text-base font-extrabold text-auto">{pillar.title}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-on-night/75">{pillar.desc}</p>
              </div>
            ))}
          </div>
        </section>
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
