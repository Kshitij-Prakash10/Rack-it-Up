import type { Metadata } from "next";
import Link from "next/link";
import { CITY_EMOJI } from "@/components/CityChips";
import { regionColor, regionInk } from "@/components/explore/regionStyle";
import { LandingPrompt } from "@/components/LandingPrompt";
import { CountUp } from "@/components/motion/CountUp";
import { TiltCard } from "@/components/motion/TiltCard";
import { atlasStats, getAtlas } from "@/features/explore";
import { cityName, stateName } from "@/i18n/names";
import { getMessages } from "@/i18n/server";
import type { City } from "@/lib/schemas";
import { CITY_INFO } from "@/lib/seed/cities";

const LIVE = Object.keys(CITY_INFO) as City[];

const FLOATERS = [
  { e: "🛺", cls: "left-[46%] top-6", r: "-8deg" },
  { e: "🚇", cls: "right-8 top-16", r: "6deg" },
  { e: "🚌", cls: "left-[52%] bottom-10", r: "4deg" },
  { e: "🗺️", cls: "right-[18%] bottom-4", r: "-5deg" },
] as const;

const GAMES = [
  { tab: "swipe", emoji: "💘", accent: "var(--rg-south)" },
  { tab: "spin", emoji: "🎡", accent: "var(--rg-central)" },
  { tab: "quiz", emoji: "🧠", accent: "var(--rg-islands)" },
] as const;

const STEPS = [
  { num: "01", accent: "bg-auto text-on-auto", ring: "border-auto-deep/40" },
  { num: "02", accent: "bg-metro text-white", ring: "border-metro/40" },
  { num: "03", accent: "bg-night text-on-night", ring: "border-ink/30" },
  { num: "04", accent: "bg-leaf text-white", ring: "border-leaf/40" },
] as const;

const MODULES = [
  {
    key: "plan",
    href: "/plan",
    dot: "bg-auto",
    topBar: "bg-auto",
    linkClass: "text-ink hover:text-metro",
  },
  {
    key: "move",
    href: "/move",
    dot: "bg-metro",
    topBar: "bg-metro",
    linkClass: "text-metro hover:text-ink",
  },
  {
    key: "match",
    href: "/match",
    dot: "bg-leaf",
    topBar: "bg-leaf",
    linkClass: "text-leaf hover:text-ink",
  },
] as const;

const EXAMPLE_OPTIONS = [
  { fare: "₹78", time: 44, co2: "0.4 kg CO₂", winner: true },
  { fare: "₹240", time: 39, co2: "1.1 kg CO₂", winner: false },
  { fare: "₹420", time: 36, co2: "2.3 kg CO₂", winner: false },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.titles.home };
}

export default async function Home() {
  const { t } = await getMessages();
  const h = t.home;
  const H = t.homePage;
  const { states } = getAtlas();
  const stats = atlasStats(states);
  const byCell = new Map(states.map((s) => [`${s.grid.row}:${s.grid.col}`, s]));

  return (
    <div className="space-y-16 pb-4">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden rounded-[28px] border border-line bg-card p-6 shadow-[0_20px_50px_-28px_rgba(30,21,55,0.2)] sm:p-10">
        <div aria-hidden className="sj-blob -left-24 -top-24 h-72 w-72 bg-[#f47230]" />
        <div aria-hidden className="sj-blob -bottom-28 left-1/3 h-72 w-72 bg-[#6a4ce2] [animation-delay:-5s]" />
        <div aria-hidden className="sj-blob -right-10 top-1/3 h-64 w-64 bg-[#00b894] [animation-delay:-9s]" />
        {FLOATERS.map((f, i) => (
          <span
            key={f.e}
            aria-hidden
            className={`sj-float pointer-events-none absolute z-0 hidden select-none text-3xl drop-shadow-sm lg:block ${f.cls}`}
            style={{ ["--i" as string]: i, ["--r" as string]: f.r }}
          >
            {f.e}
          </span>
        ))}
        {/* Decorative transit SVG backdrop */}
        <svg
          aria-hidden
          viewBox="0 0 800 400"
          className="pointer-events-none absolute -right-12 -top-10 h-[115%] w-[65%] opacity-[0.1]"
          preserveAspectRatio="xMidYMid slice"
        >
          <path
            d="M20 80 C 180 80, 220 220, 420 220 S 660 110, 820 110"
            fill="none"
            stroke="#6b2fa0"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray="60 20"
            className="sj-dash"
          />
          <path
            d="M0 280 C 160 280, 240 160, 460 160 S 660 320, 820 320"
            fill="none"
            stroke="#ffc93c"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray="6 18"
            className="sj-dash [animation-duration:4s]"
          />
          <path
            d="M140 -20 C 190 120, 320 180, 380 420"
            fill="none"
            stroke="#176b3b"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <circle cx="420" cy="220" r="14" fill="#6b2fa0" />
          <circle cx="460" cy="160" r="12" fill="#ffc93c" />
        </svg>

        <div className="relative z-10 grid gap-8 lg:grid-cols-[1.28fr_0.92fr] lg:items-center">
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-leaf/25 bg-leaf-soft px-3 py-1 text-xs font-bold text-leaf">
                <span aria-hidden className="h-2 w-2 rounded-full bg-leaf" />
                {h.badge(LIVE.length)}
              </span>
              <span className="inline-flex items-center rounded-full border border-line bg-paper px-3 py-1 text-xs font-semibold text-ink-soft">
                {H.tags}
              </span>
            </div>

            <h1 className="font-display text-[clamp(2.45rem,7vw,4.35rem)] font-extrabold leading-[0.96] tracking-tight text-ink">
              <span className="text-gradient">{h.title}</span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
              {h.lede}
            </p>

            <div className="mt-6">
              <LandingPrompt />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-ink-soft">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="h-2 w-2 rounded-full bg-auto" />
                {H.commission}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="h-2 w-2 rounded-full bg-metro" />
                {H.nightRules}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="h-2 w-2 rounded-full bg-leaf" />
                {H.co2}
              </span>
              <a
                href="#how-it-works"
                className="text-metro underline decoration-metro/35 underline-offset-4 hover:decoration-metro"
              >
                {H.seeHow}
              </a>
            </div>
          </div>

          {/* Live visual preview card */}
          <TiltCard max={5} className="rounded-[24px]">
          <aside
            aria-label={H.previewLabel}
            className="rounded-[24px] border border-line bg-paper/90 p-4 shadow-sm sm:p-5"
          >
            <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-metro">
                  {H.sampleKicker}
                </p>
                <p className="font-display text-base font-extrabold text-ink">
                  {H.sampleRoute}
                </p>
              </div>
              <span className="rounded-full bg-night px-2.5 py-1 text-[11px] font-bold text-auto">
                {H.sampleTime}
              </span>
            </div>

            <ul className="stagger mt-3 space-y-2.5">
              {EXAMPLE_OPTIONS.map((opt, i) => (
                <li
                  key={opt.fare}
                  className={`rounded-2xl border p-3 transition-colors ${
                    opt.winner ? "border-metro bg-card shadow-sm" : "border-line bg-card/65"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1.5 font-display text-sm font-extrabold text-ink">
                        {opt.winner ? <span aria-hidden className="sj-live-dot h-2 w-2 rounded-full bg-leaf" /> : null}
                        {H.options[i]?.mode}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          opt.winner ? "bg-auto text-on-auto" : "bg-paper text-ink-soft"
                        }`}
                      >
                        {H.options[i]?.badge}
                      </span>
                    </div>
                    <span className="font-display text-base font-extrabold text-ink">
                      {opt.fare}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[11px] text-ink-soft">
                    <span>{H.options[i]?.note}</span>
                    <span className="font-semibold">
                      {opt.time} {H.min} · {opt.co2}
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-3 flex items-center justify-between rounded-xl bg-leaf-soft px-3 py-2 text-xs font-semibold text-leaf">
              <span>{H.explains}</span>
              <Link href="/move" className="underline underline-offset-2 hover:text-ink">
                {H.tryMove}
              </Link>
            </div>
          </aside>
          </TiltCard>
        </div>
      </section>

      {/* 1b. STATS BAND + CITY MARQUEE */}
      <section aria-label={H.inNumbers} className="reveal space-y-5">
        <dl className="stagger grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { n: stats.liveCities, l: H.stats[0], c: "bg-auto text-on-auto" },
            { n: stats.states + stats.uts, l: H.stats[1], c: "bg-metro text-white" },
            { n: stats.cities, l: H.stats[2], c: "bg-leaf text-white" },
            { n: 0, l: H.stats[3], c: "bg-night text-on-night", prefix: "₹" },
          ].map((x) => (
            <div key={x.l} className={`rounded-[22px] p-5 shadow-[0_16px_40px_-28px_rgba(30,21,55,0.6)] ${x.c}`}>
              <dd className="font-display text-4xl font-extrabold sm:text-5xl">
                <CountUp to={x.n} prefix={x.prefix ?? ""} />
              </dd>
              <dt className="mt-1 text-xs font-bold uppercase tracking-[0.1em] opacity-85">{x.l}</dt>
            </div>
          ))}
        </dl>
        <div className="sj-marquee-wrap relative overflow-hidden rounded-full border border-line bg-card py-3 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
          <ul className="sj-marquee flex w-max gap-3" aria-label={H.marquee}>
            {[...LIVE, ...LIVE].map((c, i) => (
              <li key={`${c}-${i}`} aria-hidden={i >= LIVE.length || undefined}>
                <Link
                  href={`/plan?q=${encodeURIComponent(t.planQuery(CITY_INFO[c].label))}`}
                  tabIndex={i >= LIVE.length ? -1 : undefined}
                  className="press inline-flex items-center gap-2 rounded-full border border-line bg-paper px-4 py-1.5 text-sm font-bold text-ink hover:border-ink"
                >
                  <span aria-hidden>{CITY_EMOJI[c]}</span>
                  {cityName(t, c, CITY_INFO[c].label)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 1c. EXPLORE INDIA TEASER */}
      <section aria-labelledby="explore-heading" className="reveal grid gap-8 overflow-hidden rounded-[28px] border border-line bg-card p-6 sm:p-10 lg:grid-cols-[1fr_1.05fr] lg:items-center">
        <div className="space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">{H.exploreKicker}</p>
          <h2 id="explore-heading" className="font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
            {H.exploreTitle(stats.states, stats.uts)} <span className="text-gradient">{H.exploreTitleEm}</span>
          </h2>
          <p className="max-w-md text-ink-soft">
            {H.exploreBody}
          </p>
          <ul className="stagger grid gap-2.5 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {GAMES.map((g) => (
              <li key={g.tab}>
                <Link
                  href={`/explore?tab=${g.tab}`}
                  className="press group flex h-full flex-col rounded-2xl border-2 border-ink bg-paper p-3.5 transition hover:-translate-y-1"
                  style={{ boxShadow: `4px 4px 0 0 ${g.accent}` }}
                >
                  <span aria-hidden className="text-2xl transition-transform group-hover:scale-125">{g.emoji}</span>
                  <span className="mt-1 font-display text-sm font-extrabold">{H.games[g.tab].title}</span>
                  <span className="text-xs text-ink-soft">{H.games[g.tab].body}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/explore" className="press inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-paper">
            {H.openAtlas} <span aria-hidden>→</span>
          </Link>
        </div>
        <nav aria-label={H.statesAndUts} className="grid grid-cols-9 gap-1 sm:gap-1.5">
          {Array.from({ length: 7 * 9 }, (_, k) => {
            const s = byCell.get(`${Math.floor(k / 9)}:${k % 9}`);
            if (!s) return <span key={k} aria-hidden />;
            const live = s.cities.some((c) => c.live);
            return (
              <Link
                key={s.id}
                href={`/explore?state=${s.id}`}
                title={stateName(t, s)}
                aria-label={stateName(t, s)}
                className={`sj-pop relative grid aspect-square place-items-center rounded-lg font-display text-[10px] font-extrabold transition-transform hover:z-10 hover:scale-125 sm:rounded-xl sm:text-xs ${s.type === "ut" ? "outline-2 outline-offset-[-3px] outline-dashed outline-white/70" : ""}`}
                style={{ background: regionColor(s.region), color: regionInk(s.region), ["--i" as string]: Math.abs(s.grid.row - 3) + Math.abs(s.grid.col - 4) }}
              >
                {s.code}
                {live ? <span aria-hidden className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-white ring-1 ring-black/30" /> : null}
              </Link>
            );
          })}
        </nav>
        <p className="text-xs text-ink-soft lg:col-start-2">
          {H.tileNote}
        </p>
      </section>

      {/* 2. HOW IT WORKS — 4-STEP BRIEF */}
      <section id="how-it-works" aria-labelledby="how-heading" className="reveal scroll-mt-20">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">
              {h.howHeading}
            </p>
            <h2
              id="how-heading"
              className="font-display mt-1 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl"
            >
              {H.howTitle}
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-ink-soft">
            {H.howBody}
          </p>
        </div>

        <div className="relative">
          <div
            aria-hidden
            className="pointer-events-none absolute left-10 right-10 top-7 hidden h-[3px] rounded-full bg-metro/20 lg:block"
          />

          <ol className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <li
                key={step.num}
                className={`relative flex flex-col rounded-[22px] border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-md ${step.ring}`}
              >
                <div className="mb-4 flex items-center justify-between">
                  <span
                    className={`relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full font-display text-sm font-extrabold shadow-sm ${step.accent}`}
                  >
                    {step.num}
                  </span>
                  <span className="rounded-full bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink-soft">
                    {H.steps[i]?.tag}
                  </span>
                </div>
                <h3 className="font-display text-lg font-extrabold leading-snug text-ink">
                  {H.steps[i]?.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{H.steps[i]?.brief}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-metro/20 bg-metro-soft/65 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-relaxed text-ink">
            <strong className="font-display font-extrabold text-metro">{H.inShort}</strong> {H.inShortBody}
          </p>
          <Link
            href="/plan"
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-night px-4 py-2 text-xs font-bold text-on-night transition-colors hover:bg-metro"
          >
            {H.trySample}
          </Link>
        </div>
      </section>

      {/* 3. CORE MODULES: PLAN → MOVE → MATCH */}
      <section aria-labelledby="modules-heading" className="reveal">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">
            {H.modulesKicker}
          </p>
          <h2
            id="modules-heading"
            className="font-display mt-1 text-3xl font-extrabold tracking-tight text-ink"
          >
            {t.nav.plan} → {t.nav.move} → {t.nav.match}
          </h2>
        </div>

        <div className="stagger grid gap-5 md:grid-cols-3">
          {MODULES.map((m) => (
            <TiltCard key={m.href} className="h-full rounded-[24px]">
            <Link
              href={m.href}
              className="group relative flex h-full flex-col overflow-hidden rounded-[24px] border border-line bg-card transition-all hover:-translate-y-0.5 hover:border-ink hover:shadow-[0_18px_40px_-24px_rgba(30,21,55,0.28)]"
            >
              <div aria-hidden className={`h-1.5 w-full ${m.topBar}`} />
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-soft">
                    <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${m.dot}`} />
                    {H.modules[m.key].badge}
                  </span>
                  <span className="rounded-full bg-paper px-2.5 py-0.5 text-[11px] font-semibold text-ink-soft">
                    {H.modules[m.key].stat}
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
                  {H.modules[m.key].bullets.map((b) => (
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
            </TiltCard>
          ))}
        </div>
      </section>

      {/* 4. TRUST / REFEREE SECTION */}
      <section className="reveal grid gap-8 rounded-[28px] bg-night px-6 py-8 text-on-night sm:px-10 sm:py-10 lg:grid-cols-[1.1fr_1.1fr] lg:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-auto">
            {H.builtKicker}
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
              {H.compareNow}
            </Link>
            <Link
              href="/match"
              className="rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-bold text-on-night transition-colors hover:bg-white/20"
            >
              {H.exploreMatch}
            </Link>
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          {H.pillars.map((pillar) => (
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

      {/* 5. BOTTOM CTA BANNER */}
      <section className="reveal flex flex-col items-start justify-between gap-5 rounded-[24px] border border-metro/25 bg-gradient-to-r from-metro-soft via-card to-leaf-soft/60 px-6 py-7 sm:flex-row sm:items-center sm:px-9">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
            {H.readyTitle}
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            {H.readyBody}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/signup"
            className="rounded-full bg-metro px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-night"
          >
            {H.signUpFree}
          </Link>
          <Link
            href="/login"
            className="rounded-full border border-ink/20 bg-card px-5 py-2.5 text-sm font-bold text-ink transition-colors hover:border-ink"
          >
            {H.logIn}
          </Link>
        </div>
      </section>
    </div>
  );
}
