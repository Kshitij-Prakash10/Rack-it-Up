import Link from "next/link";
import { LandingPrompt } from "@/components/LandingPrompt";
import { CoverageSection } from "@/components/home/CoverageSection";
import { seedCoverage } from "@/components/home/coverage";
import { ExamplePrompts } from "@/components/home/ExamplePrompts";
import { getMessages } from "@/i18n/server";
import { DepartureBoard, type BoardRow } from "@/components/travel/DepartureBoard";
import { RouteRibbon } from "@/components/travel/RouteRibbon";
import { cityName } from "@/i18n/names";
import { cityLabel } from "@/lib/seed/cities";
import { getLandmarks, getPlaces } from "@/lib/seed/load";

const STEP_STYLES = [
  { accent: "bg-auto text-on-auto", ring: "border-auto-deep/40" },
  { accent: "bg-metro text-white", ring: "border-metro/40" },
  { accent: "bg-night text-on-night", ring: "border-ink/30" },
  { accent: "bg-leaf text-white", ring: "border-leaf/40" },
] as const;

const MODULES = [
  { key: "plan", href: "/plan", dot: "bg-auto", topBar: "bg-auto", linkClass: "text-ink hover:text-metro" },
  { key: "move", href: "/move", dot: "bg-metro", topBar: "bg-metro", linkClass: "text-metro hover:text-ink" },
  { key: "match", href: "/match", dot: "bg-leaf", topBar: "bg-leaf", linkClass: "text-leaf hover:text-ink" },
] as const;

export default async function Home() {
  const { t } = await getMessages();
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
  /** Illustrative card, not a computed result: labelled as a sample in the UI. */
  const sampleOptions = [
    { id: "metro", mode: `${t.modes.metro} + ${t.modes.walk}`, fare: "₹30", time: s.minutes(25), co2: "0.1 kg CO₂", badge: s.best, winner: true, note: s.saves },
    { id: "auto", mode: t.modes.auto, fare: "₹98", time: s.minutes(14), co2: "0.4 kg CO₂", badge: s.faster, winner: false, note: s.official },
    { id: "cab", mode: t.modes.cab, fare: "₹135–308", time: s.minutes(14), co2: "0.5 kg CO₂", badge: t.common.est, winner: false, note: s.split },
  ];

  return (
    <div className="space-y-16 pb-4">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden rounded-[28px] border border-line bg-card p-6 shadow-[0_20px_50px_-28px_rgba(30,21,55,0.2)] sm:p-10">
        {/* Sunrise wash: auto yellow top-left, metro purple right. Static on purpose. */}
        <div aria-hidden className="pointer-events-none absolute -left-24 -top-28 h-[360px] w-[460px] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-auto)_50%,transparent),transparent)] opacity-70 blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute -right-28 top-10 h-[340px] w-[400px] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-metro)_32%,transparent),transparent)] opacity-70 blur-2xl" />

        <div className="relative z-10 grid gap-8 lg:grid-cols-[1.28fr_0.92fr] lg:items-center">
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-leaf/25 bg-leaf-soft px-3 py-1 text-xs font-bold text-leaf">
                <span aria-hidden className="h-2 w-2 rounded-full bg-leaf" />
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

          {/* Live visual preview card */}
          <aside
            aria-label={s.label}
            className="rounded-[24px] border border-line bg-paper/90 p-4 shadow-sm sm:p-5"
          >
            <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-metro">
                  {s.kicker}
                </p>
                <p className="font-display text-base font-extrabold text-ink">
                  {s.route}
                </p>
              </div>
              <span className="rounded-full bg-night px-2.5 py-1 text-[11px] font-bold text-auto">
                {s.time}
              </span>
            </div>

            <ul className="mt-3 space-y-2.5">
              {sampleOptions.map((opt) => (
                <li
                  key={opt.id}
                  className={`rounded-2xl border p-3 transition-colors ${
                    opt.winner ? "border-metro bg-card shadow-sm" : "border-line bg-card/65"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-extrabold text-ink">
                        {opt.mode}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          opt.winner ? "bg-auto text-on-auto" : "bg-paper text-ink-soft"
                        }`}
                      >
                        {opt.badge}
                      </span>
                    </div>
                    <span className="font-display text-base font-extrabold text-ink">
                      {opt.fare}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[11px] text-ink-soft">
                    <span>{opt.note}</span>
                    <span className="font-semibold">
                      {opt.time} · {opt.co2}
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-3 flex items-center justify-between rounded-xl bg-leaf-soft px-3 py-2 text-xs font-semibold text-leaf">
              <span>{s.footer}</span>
              <Link href="/move" className="underline underline-offset-2 hover:text-ink">
                {s.tryMove}
              </Link>
            </div>
          </aside>
        </div>
        <div className="relative -mx-6 -mb-6 mt-6 sm:-mx-10 sm:-mb-10">
          <RouteRibbon stops={stops} label={t.travel.routeLabel} />
        </div>
      </section>

      <DepartureBoard rows={board} />

      {/* 2. HOW IT WORKS — 4-STEP BRIEF */}
      <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-20">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">
              {h.howHeading}
            </p>
            <h2
              id="how-heading"
              className="font-display mt-1 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl"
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

          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {h.steps.map((step, i) => (
              <li
                key={i}
                className={`relative flex flex-col rounded-[22px] border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-md ${STEP_STYLES[i % STEP_STYLES.length].ring}`}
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
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-night px-4 py-2 text-xs font-bold text-on-night transition-colors hover:bg-metro"
          >
            {h.trySample}
          </Link>
        </div>
      </section>

      {/* 3. CORE MODULES: PLAN → MOVE → MATCH */}
      <section aria-labelledby="modules-heading">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">
            {h.modulesKicker}
          </p>
          <h2
            id="modules-heading"
            className="font-display mt-1 text-3xl font-extrabold tracking-tight text-ink"
          >
            {t.nav.plan} → {t.nav.move} → {t.nav.match}
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {MODULES.map((m, i) => (
            <Link
              key={m.href}
              href={m.href}
              className="group relative flex h-full flex-col overflow-hidden rounded-[24px] border border-line bg-card transition-all hover:-translate-y-0.5 hover:border-ink hover:shadow-[0_18px_40px_-24px_rgba(30,21,55,0.28)]"
            >
              <div aria-hidden className={`h-1.5 w-full ${m.topBar}`} />
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-soft">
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
                  className={`mt-5 inline-flex items-center gap-1.5 text-sm font-bold underline-offset-4 group-hover:underline ${m.linkClass}`}
                >
                  {h.open(t.nav[m.key])} <span aria-hidden>→</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. COVERAGE — counted from the seed */}
      <CoverageSection t={t} coverage={coverage} />

      {/* 5. TRUST / REFEREE SECTION */}
      <section className="grid gap-8 rounded-[28px] bg-night px-6 py-8 text-on-night sm:px-10 sm:py-10 lg:grid-cols-[1.1fr_1.1fr] lg:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-auto">
            {h.refereeKicker}
          </p>
          <h2 className="font-display mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">
            {h.refereeTitle}
          </h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-on-night/75">
            {h.refereeBody}{" "}
            <span className="rounded bg-auto px-1 text-on-auto">{t.common.est}</span>
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/move"
              className="rounded-full bg-auto px-5 py-2.5 text-sm font-bold text-on-auto transition-transform hover:scale-[1.02]"
            >
              {h.compareNow}
            </Link>
            <Link
              href="/match"
              className="rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-bold text-on-night transition-colors hover:bg-white/20"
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

      {/* 6. BOTTOM CTA BANNER */}
      <section className="flex flex-col items-start justify-between gap-5 rounded-[24px] border border-metro/25 bg-gradient-to-r from-metro-soft via-card to-leaf-soft/60 px-6 py-7 sm:flex-row sm:items-center sm:px-9">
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
            className="rounded-full bg-metro px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-night"
          >
            {h.signup}
          </Link>
        </div>
      </section>
    </div>
  );
}
