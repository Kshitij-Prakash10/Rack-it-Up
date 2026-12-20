"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { continueAsGuest } from "@/app/account/actions";
import type { Region } from "@/features/explore/shared";
import { useI18n } from "@/i18n/client";
import type { Locale, Theme } from "@/i18n/config";
import { stateName } from "@/i18n/names";
import { AuthForm, Divider, GoogleButton } from "../account/AccountForm";
import { regionColor, regionInk } from "../explore/regionStyle";
import {
  ExploreIcon,
  MetroIcon,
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
import { TravelScene } from "../travel/TravelScene";
import { TRUST_COPY } from "../trust/copy";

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
  headlines: { locale: Locale; name: string; text: string }[];
  tiles: Tile[];
}

/** Cycles through example prompts like someone typing them (whole prompts under reduced motion). */
function Typewriter() {
  const { t } = useI18n();
  const prompts = t.landing.prompts;
  const [i, setI] = useState(0);
  const [n, setN] = useState(0);

  useEffect(() => {
    const full = prompts[i] ?? "";
    const still = lessMotion();
    const timer = setTimeout(
      () => {
        if (n < full.length) setN(still ? full.length : n + 1);
        else {
          setN(0);
          setI((x) => (x + 1) % prompts.length);
        }
      },
      n < full.length ? (still ? 0 : 42) : still ? 3500 : 1800,
    );
    return () => clearTimeout(timer);
  }, [i, n, prompts]);

  return (
    <span>
      {(prompts[i] ?? "").slice(0, n)}
      <span aria-hidden className="sj-type-caret ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[2px] bg-metro" />
    </span>
  );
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
      <div className="space-y-4 py-2 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-metro-soft text-metro">
          <PlanIcon size={24} />
        </div>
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
    <div className="space-y-3">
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
      <div key={mode} className="sj-rise space-y-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-ink">{mode === "signup" ? L.createFree : L.welcome}</h2>
          <p className="text-xs text-ink-soft sm:text-sm">{mode === "signup" ? L.signupSub : L.loginSub}</p>
        </div>
        <GoogleButton enabled={google} />
        <Divider label={mode === "signup" ? L.orSignup : L.orLogin} />
        <AuthForm mode={mode} enabled={accounts} />
      </div>
      <Divider label={L.noAccount} />
      <form action={continueAsGuest.bind(null, "/home")} className="grid gap-2 sm:grid-cols-2">
        <button
          type="submit"
          className="press sj-cta-sheen rounded-[12px] bg-auto px-4 py-2.5 text-sm font-extrabold text-on-auto shadow-xs transition-opacity hover:opacity-95"
        >
          {L.guest}
        </button>
        <button
          type="submit"
          formAction={continueAsGuest.bind(null, "/explore")}
          className="press rounded-[12px] border border-line bg-paper px-4 py-2.5 text-sm font-bold text-ink transition-colors hover:border-metro hover:text-metro"
        >
          {L.exploreIndia}
        </button>
      </form>
    </div>
  );
}

export function Landing({ theme, accounts, google, user, stats, headlines, tiles }: Props) {
  const router = useRouter();
  const { t: tr, locale } = useI18n();
  const L = tr.landing;
  const trustCopy = TRUST_COPY[locale];

  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [lang, setLang] = useState(0);
  const [query, setQuery] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (lessMotion()) return;
    const timer = setInterval(() => setLang((x) => (x + 1) % headlines.length), 2400);
    return () => clearInterval(timer);
  }, [headlines.length]);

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
    <div className="-mt-5 space-y-16 max-lg:overflow-x-clip sm:-mt-7">
      {/* Top bar: seamless glass strip over the page canvas */}
      <header className="sticky top-0 z-[1000] -mx-4 border-b border-line/70 bg-paper/80 px-4 backdrop-blur-md sm:-mx-6 sm:px-6">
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
              ["#trust", L.trustKicker],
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
                className="press sj-cta-primary hidden rounded-[12px] px-3.5 py-1.5 text-sm font-bold text-white sm:inline-block"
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

      {/* First Screen Hero: blends seamlessly into the outer page canvas, near-full-viewport height */}
      <section className="relative flex min-h-[calc(100svh-5.25rem)] flex-col justify-between gap-4 pt-1">
        {/* Soft ambient blobs that melt directly into the outer page color */}
        <div aria-hidden className="sj-blob -left-24 top-4 h-72 w-72 bg-metro/35" />
        <div aria-hidden className="sj-blob right-1/3 top-36 h-72 w-72 bg-teal/30 [animation-delay:-6s]" />
        <div aria-hidden className="sj-blob -right-12 top-8 h-60 w-60 bg-auto/30 [animation-delay:-10s]" />

        {/* Gliding sky-lane airplane above the hero */}
        <div className="-mx-2 -mb-2 overflow-hidden">
          <TravelScene variant="sky" className="h-10 sm:h-12" />
        </div>

        {/* Main 2-column hero composition */}
        <div className="relative z-10 my-auto grid items-center gap-8 py-2 lg:grid-cols-[1.18fr_0.82fr] lg:gap-10">
          {/* Left side: Brand, multilingual tagline, interactive prompt + typewriter, primary actions */}
          <div className="space-y-4">
            <p className="inline-flex flex-wrap items-center gap-2 rounded-full border border-line bg-card/85 px-3 py-1 text-xs font-semibold text-ink shadow-xs backdrop-blur-xs">
              <span aria-hidden className="sj-live-dot h-2 w-2 rounded-full bg-leaf" />
              {L.pill}
            </p>

            <h1 className="font-display font-extrabold leading-[0.95] tracking-tight text-ink">
              <span className="block text-[clamp(2.75rem,6.4vw,4.6rem)]">
                Smart<span className="text-gradient">Journey</span>
              </span>
              <span className="mt-1.5 inline-flex flex-wrap items-center gap-2.5 text-[clamp(1.7rem,3.8vw,2.6rem)]">
                AI
                <span className="rounded-full bg-night px-3.5 py-1 text-[0.46em] font-bold tracking-normal text-on-night ring-1 ring-metro/25">
                  {tr.nav.plan} · {tr.nav.move} · {tr.nav.match}
                </span>
              </span>
            </h1>

            <p className="text-xl font-bold sm:text-2xl" aria-live="off">
              <span key={lang} lang={headlines[lang].locale} className="sj-rise inline-block text-metro">
                {headlines[lang].text}
              </span>
              <span className="ml-2 align-middle text-xs font-semibold text-ink-soft">
                ({headlines[lang].name})
              </span>
            </p>

            <p className="max-w-xl text-base leading-relaxed text-ink-soft sm:text-[17px]">
              {L.lede}
            </p>

            {/* Interactive prompt box with live typewriter hint when empty */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                launchPrompt();
              }}
              className="rounded-[18px] border border-line bg-card/90 p-2 shadow-[var(--lift-soft)] backdrop-blur-xs transition-colors focus-within:border-metro"
            >
              <label htmlFor="landing-hero-prompt" className="block px-2.5 pt-1 text-xs font-semibold text-metro">
                {L.typeIt}
              </label>
              <div className="mt-1 flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative min-w-0 flex-1">
                  {/* Every example sits invisibly in one grid cell, so the box is as tall as the longest
                      one in this language and never jumps while the typewriter runs. Long prompts wrap. */}
                  <div aria-hidden className="pointer-events-none grid px-2.5 py-2 font-display text-sm font-bold leading-snug text-ink/80 sm:text-base">
                    {tr.landing.prompts.map((p) => (
                      <span key={p} className="invisible col-start-1 row-start-1">“{p}”</span>
                    ))}
                    <span className={`col-start-1 row-start-1 h-0 overflow-visible ${query ? "invisible" : ""}`}>
                      “<Typewriter />”
                    </span>
                  </div>
                  <textarea
                    id="landing-hero-prompt"
                    rows={1}
                    value={query}
                    onChange={(e) => setQuery(e.target.value.replace(/\n/g, " "))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        e.currentTarget.form?.requestSubmit();
                      }
                    }}
                    maxLength={500}
                    aria-label={tr.prompt.label}
                    enterKeyHint="go"
                    className="absolute inset-0 h-full w-full resize-none overflow-y-auto rounded-[10px] bg-transparent px-2.5 py-2 font-display text-sm font-bold leading-snug text-ink focus:outline-none sm:text-base"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="press sj-cta-primary sj-cta-sheen shrink-0 rounded-[12px] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm disabled:opacity-70"
                >
                  {tr.prompt.submit} →
                </button>
              </div>
            </form>

            <div className="flex flex-wrap items-center gap-3 pt-0.5">
              <Link
                href="/explore"
                className="press inline-flex items-center gap-2 rounded-[12px] border border-line bg-card/90 px-4 py-2.5 text-sm font-bold text-ink transition-colors hover:border-metro hover:text-metro"
              >
                <ExploreIcon size={16} />
                {tr.shell.items.explore.label}
              </Link>
              <Link
                href="/trust"
                className="text-sm font-semibold text-ink-soft underline decoration-line underline-offset-4 transition-colors hover:text-metro hover:decoration-metro"
              >
                {trustCopy.kicker}
              </Link>
            </div>

            <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-semibold text-ink-soft">
              {L.checks(stats.live).map((c) => (
                <li key={c}>
                  <span className="text-leaf" aria-hidden>✓</span> {c}
                </li>
              ))}
            </ul>
          </div>

          {/* Right side: Clean Finals AuthCard (Sign up / Log in / Google / Guest) */}
          <div
            id="join"
            className="relative scroll-mt-24 rounded-[22px] border border-line bg-card/95 p-5 shadow-[0_20px_50px_-24px_rgba(21,27,48,0.2)] backdrop-blur-sm sm:p-6"
          >
            <span
              aria-hidden
              className="absolute -right-2.5 -top-3 rotate-3 rounded-full bg-metro px-3 py-1 text-xs font-extrabold text-white shadow-sm"
            >
              {L.freeForever}
            </span>
            <AuthCard accounts={accounts} google={google} user={user} mode={mode} setMode={setMode} />
          </div>
        </div>

        {/* Blended horizon TravelScene panorama (plane, metro, auto, bus) */}
        <div className="relative z-10 -mx-2 border-t border-line/50 pt-1">
          <TravelScene variant="full" className="h-[84px] sm:h-[104px]" />
        </div>
      </section>

      {/* Dynamic Coverage Counts */}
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

      {/* 3 Pillars linked directly to Plan / Move / Match */}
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

      {/* Explore India Preview */}
      <section
        id="explore"
        className="reveal grid scroll-mt-24 gap-8 rounded-[22px] border border-line bg-card p-6 shadow-[var(--lift-soft)] sm:p-8 lg:grid-cols-[1fr_1.05fr] lg:items-center"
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

      {/* Trust & Transparency */}
      <section
        id="trust"
        className="reveal scroll-mt-24 space-y-5 rounded-[22px] border border-line bg-card p-6 shadow-[var(--lift-soft)] sm:p-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-leaf/25 bg-leaf-soft px-3 py-1 text-xs font-bold text-leaf">
              <ShieldIcon size={14} />
              <span>{L.trustKicker}</span>
            </div>
            <h2 className="font-display text-3xl font-extrabold leading-tight text-ink">
              {L.trustTitle}
            </h2>
            <p className="text-sm leading-relaxed text-ink-soft sm:text-base">{L.trustBody}</p>
          </div>
          <Link
            href="/trust"
            className="inline-flex items-center gap-1.5 rounded-[12px] border border-line bg-paper px-4 py-2 text-sm font-bold text-metro transition-colors hover:border-metro"
          >
            {trustCopy.title} <span aria-hidden>→</span>
          </Link>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {L.trust.slice(0, 4).map((item) => (
            <li key={item.title} className="rounded-[14px] border border-line bg-paper/75 p-4">
              <p className="font-display text-sm font-extrabold text-ink">✓ {item.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Final CTA: soft blended surface instead of a harsh dark box */}
      <section className="reveal rounded-[22px] border border-metro/20 bg-elevated/85 p-7 text-center shadow-[var(--lift-soft)] sm:p-10">
        <div className="mx-auto max-w-2xl space-y-4">
          <h2 className="font-display text-3xl font-extrabold leading-tight text-ink sm:text-4xl">
            {L.ready} <span className="text-gradient">{tr.home.title}</span>
          </h2>
          <p className="text-sm text-ink-soft sm:text-base">{L.readySub}</p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            {user ? (
              <Link
                href="/dashboard"
                className="press sj-cta-primary rounded-[12px] px-6 py-3 text-sm font-extrabold text-white shadow-sm"
              >
                {L.openDashboard}
              </Link>
            ) : (
              <>
                <Link
                  href="/plan"
                  className="press sj-cta-primary sj-cta-sheen rounded-[12px] px-6 py-3 text-sm font-extrabold text-white shadow-sm"
                >
                  {tr.prompt.submit} →
                </Link>
                <form action={continueAsGuest.bind(null, "/home")}>
                  <button
                    type="submit"
                    className="press rounded-[12px] border border-line bg-card px-6 py-3 text-sm font-bold text-ink transition-colors hover:border-metro hover:text-metro"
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
