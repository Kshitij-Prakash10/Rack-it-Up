import type { Metadata } from "next";
import Link from "next/link";
import { regionColor, regionInk } from "@/components/explore/regionStyle";
import {
  ExploreIcon,
  MetroIcon,
  ModeIcon,
  PackingIcon,
  PassportIcon,
  PlanIcon,
  ShieldIcon,
  SplitIcon,
  SunIcon,
} from "@/components/icons";
import { LandingPrompt } from "@/components/LandingPrompt";
import { TRUST_COPY } from "@/components/trust/copy";
import { atlasStats, getAtlas } from "@/features/explore";
import { compareLeg } from "@/features/transport";
import { stateName } from "@/i18n/names";
import { getMessages } from "@/i18n/server";
import type { City, Mode } from "@/lib/schemas";
import { CITY_INFO } from "@/lib/seed/cities";

const LIVE = Object.keys(CITY_INFO) as City[];

// Curated example prompts sent to /plan in English or Hinglish, displayed with localised labels in all 6 languages.
const EXAMPLE_QUERIES = {
  mumbai: "2 din Mumbai ghoomna hai, budget 5000, Gateway aur Bandra",
  hyderabad: "Hyderabad food and history, 2 days, ₹4,000 budget",
  varanasi: "Varanasi ghats, 2 days, ₹3,000 budget, cheapest rides",
} as const;

// Computed by the same offline scorer Move uses, so its numbers always match the app.
const SAMPLE_REQ = {
  city: "bengaluru",
  fromLandmarkId: "mg_road",
  toLandmarkId: "indiranagar",
  from: null,
  to: null,
  departAt: "21:40",
  preference: "balanced",
  safety: "standard",
  partySize: 1,
  rainCheck: true,
} as const;

const SAMPLE_HREF = `/move?city=${SAMPLE_REQ.city}&from=${SAMPLE_REQ.fromLandmarkId}&to=${SAMPLE_REQ.toLandmarkId}&at=${SAMPLE_REQ.departAt}`;

interface SampleOption {
  id: string;
  mode: Mode;
  label: string;
  fare: string;
  estimated: boolean;
  time: number;
  co2: string;
  winner: boolean;
}

async function sampleOptions(): Promise<SampleOption[]> {
  try {
    const res = await compareLeg(SAMPLE_REQ, { network: false });
    return res.options
      .filter((o) => !o.excluded)
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 3)
      .map((o, i) => ({
        id: o.id,
        mode: o.modes[0] ?? "metro",
        label: o.label,
        fare: `${o.costEstimated ? "~" : ""}₹${o.costMinInr === o.costMaxInr ? o.costMinInr : `${o.costMinInr}–${o.costMaxInr}`}`,
        estimated: o.costEstimated,
        time: o.minutes,
        co2: `${(o.co2g / 1000).toFixed(2)} kg CO₂`,
        winner: i === 0,
      }));
  } catch {
    return [];
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.titles.home };
}

export default async function Home() {
  const { t, locale } = await getMessages();
  const h = t.home;
  const H = t.homePage;
  const trustCopy = TRUST_COPY[locale];
  const { states } = getAtlas();
  const stats = atlasStats(states);
  const byCell = new Map(states.map((s) => [`${s.grid.row}:${s.grid.col}`, s]));
  const sample = await sampleOptions();

  const curatedExamples = [
    { key: "mumbai" as const, label: h.examples.items.mumbai, q: EXAMPLE_QUERIES.mumbai },
    { key: "hyderabad" as const, label: h.examples.items.hyderabad, q: EXAMPLE_QUERIES.hyderabad },
    { key: "varanasi" as const, label: h.examples.items.varanasi, q: EXAMPLE_QUERIES.varanasi },
  ];

  const tools = [
    {
      key: "plan" as const,
      href: "/plan",
      icon: <PlanIcon size={20} />,
      badgeClass: "bg-metro-soft text-metro border-metro/25",
    },
    {
      key: "move" as const,
      href: "/move",
      icon: <MetroIcon size={20} />,
      badgeClass: "bg-teal-soft text-teal border-teal/25",
    },
    {
      key: "match" as const,
      href: "/match",
      icon: <SplitIcon size={20} />,
      badgeClass: "bg-leaf-soft text-leaf border-leaf/25",
    },
  ];

  return (
    <div className="space-y-10 pb-4">
      {/* 1. PRIMARY WORKSPACE: Natural-language prompt + 3 Indic-safe curated examples */}
      <section className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--lift-soft)] sm:p-8">
        <div className="max-w-3xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-leaf/25 bg-leaf-soft px-3 py-1 text-xs font-bold text-leaf">
              <span aria-hidden className="h-2 w-2 rounded-full bg-leaf" />
              {h.badge(LIVE.length)}
            </span>
            <span className="inline-flex items-center rounded-full border border-line bg-elevated px-3 py-1 text-xs font-semibold text-ink-soft">
              {H.tags}
            </span>
          </div>

          <h1 className="font-display text-[clamp(2rem,4.5vw,3rem)] font-extrabold leading-tight tracking-tight text-ink">
            {h.title}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-ink-soft sm:text-base">
            {h.lede}
          </p>
        </div>

        <div className="mt-5">
          <LandingPrompt />
        </div>

        {/* 3 Curated Example Journeys — generous padding and wrapping so Indic scripts never clip */}
        <div className="mt-5 border-t border-line pt-4">
          <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-soft">
              {h.examples.heading}
            </p>
            <p className="text-xs text-ink-soft">{h.examples.note}</p>
          </div>
          <ul className="grid gap-2.5 sm:grid-cols-3">
            {curatedExamples.map((ex) => (
              <li key={ex.key}>
                <Link
                  href={`/plan?q=${encodeURIComponent(ex.q)}`}
                  aria-label={h.examples.plan(ex.label)}
                  className="press flex h-full items-center justify-between gap-2 rounded-[12px] border border-line bg-paper px-3.5 py-2.5 text-sm font-semibold leading-relaxed text-ink whitespace-normal break-words transition-colors hover:border-metro/60 hover:bg-elevated hover:text-metro"
                >
                  <span className="min-w-0 leading-relaxed">{ex.label}</span>
                  <span aria-hidden className="shrink-0 text-xs font-bold text-metro">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 2. SUPPORTING WORKSPACE: Plan / Move / Match + Real-scored sample journey */}
      <section aria-labelledby="workspace-tools-heading" className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        <div className="space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">
              {H.modulesKicker}
            </p>
            <h2 id="workspace-tools-heading" className="font-display mt-1 text-2xl font-extrabold text-ink">
              {t.nav.plan} → {t.nav.move} → {t.nav.match}
            </h2>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-3 lg:grid-cols-1">
            {tools.map((tool) => (
              <Link
                key={tool.key}
                href={tool.href}
                className="group flex items-start gap-4 rounded-[20px] border border-line bg-card p-5 shadow-[var(--lift-soft)] transition-[transform,border-color] duration-[var(--t-panel)] hover:-translate-y-0.5 hover:border-metro/60"
              >
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[12px] border ${tool.badgeClass}`}>
                  {tool.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-extrabold text-ink">{t.nav[tool.key]}</h3>
                    <span className="rounded-full bg-elevated px-2.5 py-0.5 text-[11px] font-semibold text-ink-soft">
                      {H.modules[tool.key].stat}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-ink">{h.stops[tool.key].line}</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">{h.stops[tool.key].body}</p>
                  <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-metro group-hover:underline">
                    {h.open(t.nav[tool.key])} <span aria-hidden>→</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Real-scored sample comparison card */}
        <aside
          aria-label={H.previewLabel}
          className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--lift-soft)]"
        >
          <div className="flex items-start justify-between gap-2 border-b border-line pb-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-teal">
                {H.sampleKicker}
              </p>
              <p className="font-display text-base font-extrabold text-ink">{H.sampleRoute}</p>
            </div>
            <span className="rounded-full bg-night px-2.5 py-1 text-[11px] font-bold text-auto">
              {H.sampleTime}
            </span>
          </div>

          <ul className="mt-3 space-y-2.5">
            {sample.map((opt) => (
              <li
                key={opt.id}
                className={`rounded-[14px] border p-3.5 ${
                  opt.winner ? "border-metro/45 bg-elevated/70" : "border-line bg-paper/70"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-[8px] ${opt.winner ? "bg-metro-soft text-metro" : "bg-card text-ink-soft"}`}>
                      <ModeIcon mode={opt.mode} size={15} />
                    </span>
                    <span className="truncate font-display text-sm font-extrabold text-ink">
                      {opt.label}
                    </span>
                    {opt.winner ? (
                      <span className="shrink-0 rounded-full bg-auto px-2 py-0.5 text-[10px] font-extrabold text-on-auto">
                        {H.options[0]?.badge}
                      </span>
                    ) : null}
                  </div>
                  <span className="shrink-0 font-display text-base font-extrabold text-ink">
                    {opt.fare}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-ink-soft">
                  <span>{opt.estimated ? t.common.est : h.sample.official}</span>
                  <span className="font-semibold">
                    {opt.time} {H.min} · {opt.co2}
                  </span>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-3.5 flex items-center justify-between gap-2 rounded-[12px] bg-leaf-soft px-3.5 py-2.5 text-xs font-semibold text-leaf">
            <span>{H.explains}</span>
            <Link href={SAMPLE_HREF} className="shrink-0 font-bold underline underline-offset-2 hover:text-ink">
              {H.tryMove}
            </Link>
          </div>
        </aside>
      </section>

      {/* 3. DISCOVERY: Explore India */}
      <section
        aria-labelledby="explore-heading"
        className="grid gap-6 rounded-[20px] border border-line bg-card p-5 shadow-[var(--lift-soft)] sm:p-7 lg:grid-cols-[1fr_0.95fr] lg:items-center"
      >
        <div className="space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-teal">{H.exploreKicker}</p>
          <h2 id="explore-heading" className="font-display text-2xl font-extrabold leading-tight text-ink sm:text-3xl">
            {H.exploreTitle(stats.states, stats.uts)} <span className="text-gradient">{H.exploreTitleEm}</span>
          </h2>
          <p className="max-w-lg text-sm leading-relaxed text-ink-soft">{H.exploreBody}</p>
          <div className="grid grid-cols-2 gap-2.5 sm:max-w-md">
            {[
              { href: "/explore", label: t.shell.items.explore.label, icon: <ExploreIcon size={16} /> },
              { href: "/seasons", label: t.shell.items.seasons.label, icon: <SunIcon size={16} /> },
              { href: "/passport", label: t.shell.items.passport.label, icon: <PassportIcon size={16} /> },
              { href: "/packing", label: t.shell.items.packing.label, icon: <PackingIcon size={16} /> },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="press flex items-center gap-2 rounded-[12px] border border-line bg-paper px-3 py-2.5 text-sm font-bold text-ink transition-colors hover:border-metro/60 hover:bg-elevated hover:text-metro"
              >
                <span className="text-metro">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </Link>
            ))}
          </div>
        </div>

        <div>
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
                  className={`relative grid aspect-square place-items-center rounded-lg font-display text-[10px] font-extrabold transition-transform duration-[var(--t-press)] hover:z-10 hover:scale-110 sm:rounded-[10px] sm:text-xs ${
                    s.type === "ut" ? "outline-2 outline-offset-[-3px] outline-dashed outline-white/70" : ""
                  }`}
                  style={{ background: regionColor(s.region), color: regionInk(s.region) }}
                >
                  {s.code}
                  {live ? <span aria-hidden className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-white ring-1 ring-black/30" /> : null}
                </Link>
              );
            })}
          </nav>
          <p className="mt-2 text-xs text-ink-soft">{H.tileNote}</p>
        </div>
      </section>

      {/* 4. SHORT TRUST & REFEREE BAR */}
      <section className="flex flex-col items-start justify-between gap-4 rounded-[20px] border border-line bg-elevated/75 px-5 py-5 sm:flex-row sm:items-center sm:px-7">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-leaf-soft text-leaf">
            <ShieldIcon size={18} />
          </span>
          <div>
            <h2 className="font-display text-base font-extrabold text-ink">{h.refereeTitle}</h2>
            <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-ink-soft sm:text-sm">
              {h.refereeBody}{" "}
              <span className="rounded bg-auto/30 px-1.5 py-0.5 font-semibold text-ink">{t.common.est}</span>
            </p>
          </div>
        </div>
        <Link
          href="/trust"
          className="press shrink-0 rounded-[12px] border border-line bg-card px-4 py-2 text-xs font-bold text-metro shadow-xs transition-colors hover:border-metro"
        >
          {trustCopy.title} →
        </Link>
      </section>
    </div>
  );
}
