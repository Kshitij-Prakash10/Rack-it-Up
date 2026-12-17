import Link from "next/link";
import { LandingPrompt } from "@/components/LandingPrompt";
import { CoverageSection } from "@/components/home/CoverageSection";
import { seedCoverage } from "@/components/home/coverage";
import { ExamplePrompts } from "@/components/home/ExamplePrompts";
import { HowItWorks, Modules, Referee } from "@/components/home/LandingSections";
import { getMessages } from "@/i18n/server";
import { DepartureBoard, type BoardRow } from "@/components/travel/DepartureBoard";
import { RouteRibbon } from "@/components/travel/RouteRibbon";
import { cityName } from "@/i18n/names";
import { cityLabel } from "@/lib/seed/cities";
import { getLandmarks, getPlaces } from "@/lib/seed/load";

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
      {/* HERO SECTION */}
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

      <HowItWorks t={t} />
      <Modules t={t} />

      {/* COVERAGE — counted from the seed */}
      <CoverageSection t={t} coverage={coverage} />

      <Referee t={t} />

      {/* BOTTOM CTA BANNER */}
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
