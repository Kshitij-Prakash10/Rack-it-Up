"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { continueAsGuest } from "@/app/account/actions";
import type { Region } from "@/features/explore/shared";
import { useI18n } from "@/i18n/client";
import type { Theme } from "@/i18n/config";
import { stateName } from "@/i18n/names";
import type { Mode } from "@/lib/schemas";
import { AuthForm, Divider, GoogleButton } from "../account/AccountForm";
import { regionColor, regionInk } from "../explore/regionStyle";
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
} from "../icons";
import { CountUp } from "../motion/CountUp";
import { lessMotion } from "../motion/lessMotion";
import { HANDOFF_PARAM, sessionStore, stashQuery } from "../plan/handoff/store";
import { LogoMark } from "../site/Logo";
import { LanguagePicker, ThemeToggle } from "../site/Preferences";
import { HeroComposition } from "../travel/HeroComposition";
import { TRUST_COPY } from "../trust/copy";

export interface ScoredPreviewOption {
  id: string;
  mode: Mode;
  label: string;
  costMinInr: number;
  costMaxInr: number;
  costEstimated: boolean;
  minutes: number;
  co2g: number;
  winner: boolean;
  note: string;
}

interface Tile {
  id: string;
  code: string;
  name: string;
  region: Region;
  row: number;
  col: number;
  ut: boolean;
  live: boolean;
}

interface Props {
  theme: Theme | null;
  accounts: boolean;
  google: boolean;
  user: { name: string } | null;
  stats: { states: number; uts: number; places: number; live: number };
  preview: ScoredPreviewOption[];
  previewHref: string;
  tiles: Tile[];
}

function formatFare(o: ScoredPreviewOption): string {
  const range = o.costMinInr === o.costMaxInr ? `${o.costMinInr}` : `${o.costMinInr}–${o.costMaxInr}`;
  return `${o.costEstimated ? "~" : ""}₹${range}`;
}

function AuthCard({
  accounts,
  google,
  user,
  mode,
  setMode,
}: {
  accounts: boolean;
  google: boolean;
  user: Props["user"];
  mode: "signup" | "login";
  setMode: (m: "signup" | "login") => void;
}) {
  const { t } = useI18n();
  const L = t.landing;
  if (user) {
    return (
      <div className="space-y-4 text-center">
        <h2 className="font-display text-2xl font-extrabold text-ink">{L.welcomeBack(user.name)}</h2>
        <p className="text-sm text-ink-soft">{L.signedIn}</p>
        <Link
          href="/dashboard"
          className="press sj-cta-primary block rounded-[12px] px-5 py-3 text-sm font-bold text-white shadow-sm"
        >
          {L.openDashboard}
        </Link>
        <Link href="/home" className="block text-sm font-bold text-metro hover:underline">
          {L.goHome}
        </Link>
      </div>
    );
  }
  return (
    <div className="space-y-3.5">
      <div role="tablist" aria-label={L.account} className="grid grid-cols-2 rounded-[12px] border border-line bg-paper p-1">
        {(["signup", "login"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`press rounded-[9px] py-1.5 text-sm font-bold transition ${
              mode === m ? "bg-card text-ink shadow-xs" : "text-ink-soft hover:text-ink"
            }`}
          >
            {m === "signup" ? L.signUp : L.logIn}
          </button>
        ))}
      </div>
      <div key={mode} className="space-y-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-ink">{mode === "signup" ? L.createFree : L.welcome}</h2>
          <p className="text-sm text-ink-soft">{mode === "signup" ? L.signupSub : L.loginSub}</p>
        </div>
        <GoogleButton enabled={google} />
        <Divider label={mode === "signup" ? L.orSignup : L.orLogin} />
        <AuthForm mode={mode} enabled={accounts} />
      </div>
      <Divider label={L.noAccount} />
      <form action={continueAsGuest.bind(null, "/home")} className="grid gap-2 sm:grid-cols-2">
        <button
          type="submit"
          className="press rounded-[12px] bg-auto px-4 py-2.5 text-sm font-extrabold text-on-auto transition-opacity hover:opacity-95"
        >
          {L.guest}
        </button>
        <button
          type="submit"
          formAction={continueAsGuest.bind(null, "/explore")}
          className="press rounded-[12px] border border-line bg-paper px-4 py-2.5 text-sm font-bold text-ink hover:border-metro hover:text-metro"
        >
          {L.exploreIndia}
        </button>
      </form>
    </div>
  );
}

export function Landing({ theme, accounts, google, user, stats, preview, previewHref, tiles }: Props) {
  const router = useRouter();
  const { t: tr, locale } = useI18n();
  const L = tr.landing;
  const trustCopy = TRUST_COPY[locale];

  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [pick, setPick] = useState(0);
  const [query, setQuery] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const join = (m: "signup" | "login") => {
    setMode(m);
    document.getElementById("join")?.scrollIntoView({ behavior: lessMotion() ? "auto" : "smooth", block: "center" });
  };

  const launchPrompt = (rawText?: string) => {
    const text = (rawText ?? query).trim();
    if (!text) {
      router.push("/plan");
      return;
    }
    const token = stashQuery(text.slice(0, 500), sessionStore());
    if (!token) {
      router.push("/plan");
      return;
    }
    setSubmitting(true);
    router.push(`/plan?${HANDOFF_PARAM}=${token}`);
  };

  const byCell = new Map(tiles.map((t) => [`${t.row}:${t.col}`, t]));
  const selected = preview[pick] ?? preview[0] ?? null;
  const maxFare = Math.max(...preview.map((o) => o.costMaxInr), 1);

  const pillars = [
    {
      key: "plan" as const,
      href: "/plan",
      icon: <PlanIcon size={20} />,
      accent: "bg-metro-soft text-metro border-metro/25",
      title: tr.nav.plan,
      line: tr.home.stops.plan.line,
      body: tr.home.stops.plan.body,
      stat: tr.home.modules.plan.stat,
    },
    {
      key: "move" as const,
      href: "/move",
      icon: <MetroIcon size={20} />,
      accent: "bg-teal-soft text-teal border-teal/25",
      title: tr.nav.move,
      line: tr.home.stops.move.line,
      body: tr.home.stops.move.body,
      stat: tr.home.modules.move.stat,
    },
    {
      key: "match" as const,
      href: "/match",
      icon: <SplitIcon size={20} />,
      accent: "bg-leaf-soft text-leaf border-leaf/25",
      title: tr.nav.match,
      line: tr.home.stops.match.line,
      body: tr.home.stops.match.body,
      stat: tr.home.modules.match.stat,
    },
  ];

  return (
    <div className="-mt-5 space-y-14 sm:-mt-7">
      {/* Top bar */}
      <header className="sticky top-0 z-[1000] -mx-4 border-b border-line bg-paper/85 px-4 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="flex h-15 items-center justify-between gap-3">
          <Link href="/" className="group flex items-center gap-2" aria-label="SmartJourney AI">
            <span className="transition-transform duration-[var(--t-panel)] group-hover:-rotate-6 group-hover:scale-105">
              <LogoMark />
            </span>
            <span className="hidden whitespace-nowrap font-display text-lg font-extrabold tracking-tight text-ink min-[430px]:inline">
              Smart<span className="text-metro">Journey</span> AI
            </span>
          </Link>
          <nav aria-label={L.sections.label} className="hidden items-center gap-1 text-sm font-semibold text-ink-soft lg:flex">
            {[
              ["#benefits", L.sections.benefits],
              ["#explore", L.sections.explore],
              ["#join", L.account],
            ].map(([h, l]) => (
              <a key={h} href={h} className="rounded-[10px] px-3 py-1.5 transition-colors hover:bg-elevated hover:text-metro">
                {l}
              </a>
            ))}
            <Link href="/trust" className="rounded-[10px] px-3 py-1.5 transition-colors hover:bg-elevated hover:text-metro">
              {trustCopy.kicker}
            </Link>
          </nav>
          <div className="flex items-center gap-1.5">
            <LanguagePicker />
            <ThemeToggle initial={theme} />
            {user ? (
              <Link
                href="/dashboard"
                className="press sj-cta-primary hidden rounded-[12px] px-3.5 py-2 text-sm font-bold text-white sm:inline-block"
              >
                {L.dashboard}
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => join("login")}
                  className="press hidden rounded-[12px] border border-line bg-card px-3.5 py-1.5 text-sm font-bold text-ink transition-colors hover:border-metro hover:text-metro sm:inline-block"
                >
                  {L.logIn}
                </button>
                <button
                  type="button"
                  onClick={() => join("signup")}
                  className="press sj-cta-primary whitespace-nowrap rounded-[12px] px-3.5 py-1.5 text-sm font-bold text-white"
                >
                  {L.signUp}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Showcase: midnight-blue -> royal-violet -> deep-teal, fits above the fold on 1366x768 */}
      <section className="sj-hero-gradient relative overflow-hidden rounded-[24px] border border-white/10 shadow-[0_24px_60px_-24px_rgba(11,18,40,0.65)]">
        <div className="relative z-10 grid items-center gap-7 px-5 pb-6 pt-7 sm:px-8 sm:pt-9 lg:grid-cols-[1.16fr_0.84fr] lg:gap-9 lg:px-10 lg:pb-4 lg:pt-10">
          {/* Desktop Left: Identity, crisp value prop, natural-language prompt, primary/secondary/guest CTAs */}
          <div className="space-y-4">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white/95 backdrop-blur-xs">
              <span aria-hidden className="sj-live-dot h-2 w-2 rounded-full bg-[#65dfa5]" />
              <span>{L.pill}</span>
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-[clamp(2.1rem,4.6vw,3.35rem)] font-extrabold leading-[1.02] tracking-tight text-white">
                SmartJourney AI
                <span className="mt-1 block text-[clamp(1.25rem,2.4vw,1.75rem)] font-bold text-[#55ddc7]">
                  {tr.home.title}
                </span>
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
                {tr.home.lede}
              </p>
            </div>

            {/* Natural-language trip input right in the hero */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                launchPrompt();
              }}
              className="rounded-[16px] border border-white/20 bg-white/10 p-1.5 backdrop-blur-md transition-colors focus-within:border-[#55ddc7]/70 focus-within:bg-white/14"
            >
              <label htmlFor="landing-hero-prompt" className="sr-only">
                {tr.prompt.label}
              </label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  id="landing-hero-prompt"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  maxLength={500}
                  placeholder={L.prompts[0] ?? tr.prompt.placeholder}
                  className="min-w-0 flex-1 rounded-[10px] bg-transparent px-3 py-2.5 text-sm font-medium text-white placeholder:text-white/65 focus:outline-none sm:text-[15px]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="press shrink-0 rounded-[12px] bg-[#ffb547] px-5 py-2.5 text-sm font-extrabold text-[#151b30] shadow-sm transition-opacity hover:opacity-95 disabled:opacity-70"
                >
                  {tr.prompt.submit} →
                </button>
              </div>
            </form>

            {/* Primary / Secondary / Guest access clearly above the fold */}
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <Link
                href="/explore"
                className="press inline-flex items-center gap-2 rounded-[12px] border border-white/25 bg-white/10 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-white/20"
              >
                <ExploreIcon size={16} />
                {tr.shell.items.explore.label}
              </Link>
              <form action={continueAsGuest.bind(null, "/home")}>
                <button
                  type="submit"
                  className="press inline-flex items-center gap-1.5 rounded-[12px] border border-[#55ddc7]/40 bg-[#55ddc7]/15 px-4 py-2 text-sm font-bold text-[#f5f7ff] transition-colors hover:bg-[#55ddc7]/25"
                >
                  {L.guest}
                </button>
              </form>
              <Link
                href="/trust"
                className="text-xs font-semibold text-white/75 underline decoration-white/30 underline-offset-4 transition-colors hover:text-white"
              >
                {trustCopy.kicker}
              </Link>
            </div>
          </div>

          {/* Desktop Right: Real-scored interactive trip preview */}
          <aside
            aria-label={tr.homePage.previewLabel}
            className="rounded-[20px] border border-white/15 bg-[#0b1020]/70 p-4 text-[#f5f7ff] shadow-xl backdrop-blur-md sm:p-5"
          >
            <div className="flex items-start justify-between gap-2 border-b border-white/12 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#55ddc7]">
                  {tr.homePage.sampleKicker}
                </p>
                <p className="font-display text-base font-extrabold text-white">
                  {tr.homePage.sampleRoute}
                </p>
              </div>
              <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-[#ffb547]">
                {tr.homePage.sampleTime}
              </span>
            </div>

            {preview.length > 0 ? (
              <>
                <div role="radiogroup" aria-label={L.rideOption} className="mt-3 space-y-2">
                  {preview.map((opt, idx) => {
                    const active = pick === idx;
                    const barWidth = Math.max(14, Math.round((opt.costMaxInr / maxFare) * 100));
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setPick(idx)}
                        className={`press w-full rounded-[14px] border p-3 text-left transition-colors ${
                          active
                            ? "border-[#55ddc7]/65 bg-white/14"
                            : "border-white/10 bg-white/[0.04] hover:bg-white/[0.09]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-[8px] ${active ? "bg-[#55ddc7]/20 text-[#55ddc7]" : "bg-white/10 text-white/80"}`}>
                              <ModeIcon mode={opt.mode} size={15} />
                            </span>
                            <span className="truncate font-display text-sm font-bold text-white">
                              {opt.label}
                            </span>
                            {opt.winner ? (
                              <span className="shrink-0 rounded-full bg-[#ffb547] px-2 py-0.5 text-[10px] font-extrabold text-[#151b30]">
                                {tr.homePage.options[0]?.badge}
                              </span>
                            ) : null}
                          </div>
                          <span className="shrink-0 font-display text-base font-extrabold text-white">
                            {formatFare(opt)}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-white/75">
                          <span>
                            {opt.minutes} {L.min} · {(opt.co2g / 1000).toFixed(2)} kg CO₂
                          </span>
                          <span>{opt.costEstimated ? tr.common.est : tr.home.sample.official}</span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10" aria-hidden>
                          <div
                            className="h-full rounded-full transition-[width] duration-[var(--t-result)]"
                            style={{
                              width: `${barWidth}%`,
                              background: opt.winner ? "linear-gradient(90deg, #65dfa5, #55ddc7)" : "rgba(183, 161, 255, 0.75)",
                            }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selected ? (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-[12px] border border-white/12 bg-white/[0.06] px-3 py-2 text-xs">
                    <span className="truncate text-white/85">{selected.note}</span>
                    <Link href={previewHref} className="shrink-0 font-bold text-[#55ddc7] hover:underline">
                      {tr.homePage.tryMove}
                    </Link>
                  </div>
                ) : null}
              </>
            ) : null}
          </aside>
        </div>

        {/* Coherent original SVG travel composition along hero horizon */}
        <div className="relative z-0 -mt-1">
          <HeroComposition className="h-[88px] sm:h-[110px]" />
        </div>
      </section>

      {/* Dynamic Coverage Counts (read directly from bundled data) */}
      <section aria-label={L.inNumbers} className="reveal">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { n: stats.live, label: L.stats[3], accent: "text-metro" },
            { n: stats.states, label: L.stats[0], accent: "text-teal" },
            { n: stats.uts, label: L.stats[1], accent: "text-leaf" },
            { n: stats.places, label: L.stats[2], accent: "text-auto-deep" },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-[20px] border border-line bg-card p-4 text-center shadow-[var(--lift-soft)]"
            >
              <dd className={`font-display text-3xl font-extrabold sm:text-4xl ${item.accent}`}>
                <CountUp to={item.n} />
              </dd>
              <dt className="mt-1 text-xs font-bold uppercase tracking-wider text-ink-soft">{item.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      {/* 3 Concise Benefits linked directly to Plan / Move / Match */}
      <section id="benefits" className="reveal scroll-mt-24 space-y-5">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">{tr.home.modulesKicker}</p>
          <h2 className="font-display mt-1 text-3xl font-extrabold leading-tight text-ink sm:text-4xl">
            {tr.nav.plan} → {tr.nav.move} → {tr.nav.match}
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {pillars.map((p) => (
            <Link
              key={p.key}
              href={p.href}
              className="group flex flex-col rounded-[20px] border border-line bg-card p-6 shadow-[var(--lift-soft)] transition-[transform,border-color,box-shadow] duration-[var(--t-panel)] hover:-translate-y-0.5 hover:border-metro/60"
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`grid h-10 w-10 place-items-center rounded-[12px] border ${p.accent}`}>
                  {p.icon}
                </span>
                <span className="rounded-full bg-elevated px-2.5 py-0.5 text-[11px] font-semibold text-ink-soft">
                  {p.stat}
                </span>
              </div>
              <h3 className="font-display mt-4 text-xl font-extrabold text-ink">{p.title}</h3>
              <p className="mt-1 text-sm font-semibold text-ink">{p.line}</p>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">{p.body}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-metro group-hover:underline">
                {tr.home.open(p.title)} <span aria-hidden>→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Visually Attractive Explore India Preview */}
      <section
        id="explore"
        className="reveal grid scroll-mt-24 gap-8 rounded-[24px] border border-line bg-card p-6 shadow-[var(--lift-soft)] sm:p-8 lg:grid-cols-[1fr_1.05fr] lg:items-center"
      >
        <div className="space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-teal">{L.exploreKicker}</p>
          <h2 className="font-display text-3xl font-extrabold leading-tight text-ink sm:text-4xl">
            {L.exploreTitle(stats.states, stats.uts)} <span className="text-gradient">{L.exploreTitleEm}</span>
          </h2>
          <p className="text-sm leading-relaxed text-ink-soft sm:text-base">{L.exploreBody}</p>
          <ul className="grid grid-cols-2 gap-2.5">
            {[
              { href: "/explore", label: tr.shell.items.explore.label, icon: <ExploreIcon size={17} /> },
              { href: "/seasons", label: tr.shell.items.seasons.label, icon: <SunIcon size={17} /> },
              { href: "/passport", label: tr.shell.items.passport.label, icon: <PassportIcon size={17} /> },
              { href: "/packing", label: tr.shell.items.packing.label, icon: <PackingIcon size={17} /> },
            ].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="press flex items-center gap-2.5 rounded-[12px] border border-line bg-paper px-3.5 py-2.5 text-sm font-bold text-ink transition-colors hover:border-metro/60 hover:bg-elevated hover:text-metro"
                >
                  <span className="text-metro">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <nav aria-label={L.statesAndUts} className="grid grid-cols-9 gap-1 sm:gap-1.5">
          {Array.from({ length: 63 }, (_, k) => {
            const tile = byCell.get(`${Math.floor(k / 9)}:${k % 9}`);
            if (!tile) return <span key={k} aria-hidden />;
            return (
              <Link
                key={tile.id}
                href={`/explore?state=${tile.id}`}
                title={stateName(tr, tile)}
                aria-label={stateName(tr, tile)}
                className={`relative grid aspect-square place-items-center rounded-lg font-display text-[10px] font-extrabold transition-transform duration-[var(--t-press)] hover:z-10 hover:scale-110 sm:rounded-[10px] sm:text-xs ${
                  tile.ut ? "outline-2 outline-offset-[-3px] outline-dashed outline-white/70" : ""
                }`}
                style={{ background: regionColor(tile.region), color: regionInk(tile.region) }}
              >
                {tile.code}
                {tile.live ? <span aria-hidden className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-white ring-1 ring-black/30" /> : null}
              </Link>
            );
          })}
        </nav>
      </section>

      {/* Trust & Account Secondary Section */}
      <section id="join" className="reveal grid scroll-mt-24 gap-6 lg:grid-cols-[1fr_0.95fr] lg:items-start">
        <div className="space-y-4 rounded-[20px] border border-line bg-card p-6 shadow-[var(--lift-soft)] sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-leaf/25 bg-leaf-soft px-3 py-1 text-xs font-bold text-leaf">
            <ShieldIcon size={14} />
            <span>{L.trustKicker}</span>
          </div>
          <h2 className="font-display text-3xl font-extrabold leading-tight text-ink">
            {L.trustTitle}
          </h2>
          <p className="text-sm leading-relaxed text-ink-soft sm:text-base">{L.trustBody}</p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {L.trust.slice(0, 4).map((item) => (
              <li key={item.title} className="rounded-[14px] border border-line bg-paper/75 p-3.5">
                <p className="font-display text-sm font-extrabold text-ink">✓ {item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">{item.body}</p>
              </li>
            ))}
          </ul>
          <Link
            href="/trust"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-metro hover:underline"
          >
            {trustCopy.title} <span aria-hidden>→</span>
          </Link>
        </div>

        <div className="rounded-[20px] border border-line bg-card p-6 shadow-[var(--lift-soft)] sm:p-7">
          <AuthCard accounts={accounts} google={google} user={user} mode={mode} setMode={setMode} />
        </div>
      </section>

      {/* Final CTA */}
      <section className="sj-hero-gradient reveal rounded-[24px] border border-white/10 p-7 text-center sm:p-11">
        <div className="mx-auto max-w-2xl space-y-4">
          <h2 className="font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl">
            {L.ready} <span className="text-[#55ddc7]">{tr.home.title}</span>
          </h2>
          <p className="text-sm text-white/80 sm:text-base">{L.readySub}</p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            {user ? (
              <Link
                href="/dashboard"
                className="press rounded-[12px] bg-[#ffb547] px-6 py-3 text-sm font-extrabold text-[#151b30]"
              >
                {L.openDashboard}
              </Link>
            ) : (
              <>
                <Link
                  href="/plan"
                  className="press rounded-[12px] bg-[#ffb547] px-6 py-3 text-sm font-extrabold text-[#151b30]"
                >
                  {tr.prompt.submit} →
                </Link>
                <form action={continueAsGuest.bind(null, "/home")}>
                  <button
                    type="submit"
                    className="press rounded-[12px] border border-white/25 bg-white/10 px-6 py-3 text-sm font-bold text-white hover:bg-white/20"
                  >
                    {L.guestPlain}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
