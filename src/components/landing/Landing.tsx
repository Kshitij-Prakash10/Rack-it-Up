"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { continueAsGuest } from "@/app/account/actions";
import type { Region } from "@/features/explore/shared";
import type { Locale, Theme } from "@/i18n/config";
import { AuthForm, Divider, GoogleButton } from "../account/AccountForm";
import { regionColor, regionInk } from "../explore/regionStyle";
import { CountUp } from "../motion/CountUp";
import { lessMotion } from "../motion/lessMotion";
import { TiltCard } from "../motion/TiltCard";
import { LogoMark } from "../site/Logo";
import { LanguagePicker, ThemeToggle } from "../site/Preferences";
import { TravelScene } from "../travel/TravelScene";
import { useI18n } from "@/i18n/client";
import { stateName } from "@/i18n/names";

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

const BENEFITS = [
  { emoji: "💸", color: "var(--color-auto)" },
  { emoji: "🌙", color: "var(--color-metro)" },
  { emoji: "🗣️", color: "var(--rg-south)" },
  { emoji: "🎚️", color: "var(--rg-central)" },
  { emoji: "🤝", color: "var(--color-leaf)" },
  { emoji: "🌱", color: "var(--rg-northeast)" },
  { emoji: "🗺️", color: "var(--rg-north)" },
  { emoji: "🎮", color: "var(--rg-islands)" },
  { emoji: "🎒", color: "var(--rg-west)" },
] as const;

const STEPS = [
  { n: "01", emoji: "💬" },
  { n: "02", emoji: "📝" },
  { n: "03", emoji: "🚇" },
  { n: "04", emoji: "🤝" },
] as const;

const SAMPLE = [
  { emoji: "🚇", fare: 78, min: 44, co2: 0.4 },
  { emoji: "🛺", fare: 240, min: 39, co2: 1.1 },
  { emoji: "🚕", fare: 420, min: 36, co2: 2.3 },
] as const;

const PEOPLE = ["🎓", "🧕", "👨‍👩‍👧", "🧳", "🎒"] as const;

/** Cycles through example prompts like someone typing them (whole prompts, no typing, with reduced motion). */
function Typewriter() {
  const { t } = useI18n();
  const PROMPTS = t.landing.prompts;
  const [i, setI] = useState(0);
  const [n, setN] = useState(0);
  useEffect(() => {
    const full = PROMPTS[i];
    const still = lessMotion();
    const t = setTimeout(
      () => {
        if (n < full.length) setN(still ? full.length : n + 1);
        else {
          setN(0);
          setI((x) => (x + 1) % PROMPTS.length);
        }
      },
      n < full.length ? (still ? 0 : 45) : still ? 3500 : 1800,
    );
    return () => clearTimeout(t);
  }, [i, n, PROMPTS]);
  return (
    <span>
      {(PROMPTS[i] ?? "").slice(0, n)}
      <span aria-hidden className="sj-type-caret ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[3px] bg-metro" />
    </span>
  );
}

function AuthCard({ accounts, google, user, mode, setMode }: { accounts: boolean; google: boolean; user: Props["user"]; mode: "signup" | "login"; setMode: (m: "signup" | "login") => void }) {
  const { t } = useI18n();
  const L = t.landing;
  if (user) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-5xl" aria-hidden>👋</p>
        <h2 className="font-display text-2xl font-extrabold">{L.welcomeBack(user.name)}</h2>
        <p className="text-sm text-ink-soft">{L.signedIn}</p>
        <Link href="/dashboard" className="press block rounded-full border-2 border-ink bg-auto px-5 py-3 font-extrabold text-on-auto shadow-[3px_3px_0_0_var(--color-ink)]">{L.openDashboard}</Link>
        <Link href="/home" className="block text-sm font-bold text-metro hover:underline">{L.goHome}</Link>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <div role="tablist" aria-label={L.account} className="grid grid-cols-2 rounded-full border border-line bg-paper p-1">
        {(["signup", "login"] as const).map((m) => (
          <button key={m} role="tab" type="button" aria-selected={mode === m} onClick={() => setMode(m)} className={`press rounded-full py-1.5 text-sm font-extrabold transition ${mode === m ? "bg-ink text-paper shadow" : "text-ink-soft hover:text-ink"}`}>
            {m === "signup" ? L.signUp : L.logIn}
          </button>
        ))}
      </div>
      <div key={mode} className="sj-rise space-y-3">
        <div>
          <h2 className="font-display text-xl font-extrabold sm:text-2xl">{mode === "signup" ? L.createFree : L.welcome}</h2>
          <p className="text-sm text-ink-soft">{mode === "signup" ? L.signupSub : L.loginSub}</p>
        </div>
        <GoogleButton enabled={google} />
        <Divider label={mode === "signup" ? L.orSignup : L.orLogin} />
        <AuthForm mode={mode} enabled={accounts} />
      </div>
      <Divider label={L.noAccount} />
      <form action={continueAsGuest.bind(null, "/")} className="grid gap-2 sm:grid-cols-2">
        <button type="submit" className="press sj-cta-sheen rounded-full border-2 border-ink bg-auto px-4 py-2.5 text-sm font-extrabold text-on-auto shadow-[3px_3px_0_0_var(--color-ink)]">{L.guest}</button>
        <button type="submit" formAction={continueAsGuest.bind(null, "/explore")} className="press rounded-full border border-line bg-card px-4 py-2.5 text-sm font-bold hover:border-ink">{L.exploreIndia}</button>
      </form>
    </div>
  );
}

export function Landing({ theme, accounts, google, user, stats, headlines, tiles }: Props) {
  const { t: tr } = useI18n();
  const L = tr.landing;
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [pick, setPick] = useState(0);
  const [lang, setLang] = useState(0);
  useEffect(() => {
    if (lessMotion()) return;
    const t = setInterval(() => setLang((x) => (x + 1) % headlines.length), 2200);
    return () => clearInterval(t);
  }, [headlines.length]);

  const join = (m: "signup" | "login") => {
    setMode(m);
    document.getElementById("join")?.scrollIntoView({ behavior: lessMotion() ? "auto" : "smooth", block: "center" });
  };
  const byCell = new Map(tiles.map((t) => [`${t.row}:${t.col}`, t]));
  const s = SAMPLE[pick];

  return (
    <div className="-mt-5 space-y-20 sm:-mt-7">
      {/* Top bar: brand, sections, language, theme, sign-in */}
      <header className="sticky top-0 z-[1000] -mx-4 border-b border-line bg-paper/80 px-4 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-3">
          <Link href="/" className="group flex items-center gap-2" aria-label="SmartJourney AI">
            <span className="transition-transform group-hover:-rotate-6 group-hover:scale-110"><LogoMark /></span>
            <span className="hidden whitespace-nowrap font-display text-lg font-extrabold tracking-tight min-[430px]:inline">Smart<span className="text-metro">Journey</span> AI</span>
          </Link>
          <nav aria-label={L.sections.label} className="hidden items-center gap-1 text-sm font-bold text-ink-soft lg:flex">
            {[["#benefits", L.sections.benefits], ["#how", L.sections.how], ["#demo", L.sections.demo], ["#explore", L.sections.explore], ["#faq", L.sections.faq]].map(([h, l]) => (
              <a key={h} href={h} className="rounded-full px-3 py-1.5 hover:bg-metro-soft hover:text-metro">{l}</a>
            ))}
          </nav>
          <div className="flex items-center gap-1.5">
            <LanguagePicker />
            <ThemeToggle initial={theme} />
            {user ? (
              <Link href="/dashboard" className="press hidden rounded-full bg-ink px-4 py-2 text-sm font-bold text-paper sm:inline-block">{L.dashboard}</Link>
            ) : (
              <>
                <button type="button" onClick={() => join("login")} className="press hidden rounded-full border border-line bg-card px-4 py-2 text-sm font-bold hover:border-ink sm:inline-block">{L.logIn}</button>
                <button type="button" onClick={() => join("signup")} className="press whitespace-nowrap rounded-full bg-ink px-4 py-2 text-sm font-bold text-paper">{L.signUp}</button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative space-y-6">
        <div aria-hidden className="sj-blob -left-24 -top-10 h-80 w-80 bg-[#f47230]" />
        <div aria-hidden className="sj-blob right-1/3 top-40 h-72 w-72 bg-[#5b2cc9] [animation-delay:-6s]" />

        {/* Visible sky-lane airplane gliding across the login hero */}
        <div className="-mb-3 -mt-2 overflow-hidden">
          <TravelScene variant="sky" className="h-12 sm:h-14" />
        </div>

        <div className="relative grid items-start gap-8 lg:grid-cols-[1.18fr_0.96fr] lg:gap-10">
          <div className="relative space-y-4">
            <p className="inline-flex flex-wrap items-center gap-2 rounded-full border border-line bg-card/95 px-3 py-1 text-xs font-bold shadow-xs">
              <span aria-hidden className="sj-live-dot h-2 w-2 rounded-full bg-leaf" /> {L.pill}
            </p>
            <h1 className="font-display font-extrabold leading-[0.94] tracking-tight">
              <span className="block text-[clamp(2.6rem,6.5vw,4.5rem)]">
                Smart<span className="text-gradient">Journey</span>
              </span>
              <span className="mt-1 inline-flex flex-wrap items-center gap-2.5 text-[clamp(1.75rem,4vw,2.75rem)]">
                AI
                <span className="rounded-full bg-night px-3.5 py-1 text-[0.46em] font-bold text-on-night ring-1 ring-white/10">
                  {tr.nav.plan} · {tr.nav.move} · {tr.nav.match}
                </span>
              </span>
            </h1>
            <p className="text-xl font-bold sm:text-2xl" aria-live="off">
              <span key={lang} lang={headlines[lang].locale} className="sj-rise inline-block text-metro">{headlines[lang].text}</span>
              <span className="ml-2 align-middle text-xs font-semibold text-ink-soft">({headlines[lang].name})</span>
            </p>
            <p className="max-w-xl text-base leading-relaxed text-ink-soft sm:text-[17px]">
              {L.lede}
            </p>
            <div className="rounded-2xl border border-line bg-card/95 p-3.5 shadow-[0_14px_34px_-20px_rgba(23,18,43,0.22)]">
              <p className="text-xs font-semibold text-metro">{L.typeIt}</p>
              <p className="mt-1 min-h-[4.6rem] font-display text-base font-bold sm:min-h-[3.4rem] sm:text-lg">“<Typewriter />”</p>
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <button type="button" onClick={() => join("signup")} className="press sj-cta-sheen rounded-full border-2 border-ink bg-auto px-6 py-3 font-extrabold text-on-auto shadow-[4px_4px_0_0_var(--color-ink)]">{L.getStarted}</button>
              <a href="#demo" className="press rounded-full border border-line bg-card px-6 py-3 font-bold hover:border-metro hover:text-metro">{L.seeSample}</a>
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-semibold text-ink-soft">
              {L.checks(stats.live).map((c) => <li key={c}><span className="text-leaf" aria-hidden>✓</span> {c}</li>)}
            </ul>
          </div>

          <div id="join" className="relative scroll-mt-24 rounded-[26px] border-2 border-ink bg-card p-4 shadow-[6px_6px_0_0_var(--color-ink)] sm:p-5">
            <span aria-hidden className="absolute -right-3 -top-3 rotate-6 rounded-full bg-metro px-3 py-1 text-xs font-extrabold text-white shadow">{L.freeForever}</span>
            <AuthCard accounts={accounts} google={google} user={user} mode={mode} setMode={setMode} />
          </div>
        </div>

        {/* Visible metro train, airplane, auto-rickshaw & bus panorama below the login hero */}
        <div className="overflow-hidden rounded-[22px] border border-line/80 bg-card/75 px-2 py-1 shadow-[0_10px_28px_-18px_rgba(23,18,43,0.18)]">
          <TravelScene variant="full" className="h-[96px] sm:h-[116px]" />
        </div>
      </section>

      {/* Stats */}
      <section aria-label={L.inNumbers} className="reveal">
        <dl className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { n: stats.states, l: L.stats[0] },
            { n: stats.uts, l: L.stats[1] },
            { n: stats.places, l: L.stats[2] },
            { n: stats.live, l: L.stats[3] },
            { n: 5, l: L.stats[4] },
            { n: 0, l: L.stats[5], prefix: "₹" },
          ].map((x, i) => (
            <div key={x.l} className="rounded-[22px] border border-line bg-card p-4 text-center">
              <dd className="font-display text-4xl font-extrabold" style={{ color: ["var(--rg-north)", "var(--rg-islands)", "var(--rg-south)", "var(--color-auto-deep)", "var(--color-metro)", "var(--color-leaf)"][i] }}>
                <CountUp to={x.n} prefix={x.prefix ?? ""} />
              </dd>
              <dt className="text-xs font-bold uppercase tracking-wide text-ink-soft">{x.l}</dt>
            </div>
          ))}
        </dl>
      </section>

      {/* Benefits */}
      <section id="benefits" className="reveal scroll-mt-24 space-y-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-metro">{L.benefitsKicker}</p>
          <h2 className="font-display text-4xl font-extrabold leading-tight">{L.benefitsTitle} <span className="text-gradient">{L.benefitsTitleEm}</span></h2>
        </div>
        <ul className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((b, i) => (
            <li key={b.emoji}>
              <TiltCard className="h-full rounded-[22px]">
                <div className="group relative h-full overflow-hidden rounded-[22px] border border-line bg-card p-5">
                  <span aria-hidden className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-20 transition-transform duration-500 group-hover:scale-150" style={{ background: b.color }} />
                  <span aria-hidden className="relative grid h-12 w-12 place-items-center rounded-2xl text-2xl" style={{ background: `color-mix(in oklab, ${b.color} 22%, transparent)` }}>{b.emoji}</span>
                  <h3 className="relative mt-3 font-display text-lg font-extrabold">{L.benefits[i]?.title}</h3>
                  <p className="relative mt-1 text-sm leading-relaxed text-ink-soft">{L.benefits[i]?.body}</p>
                </div>
              </TiltCard>
            </li>
          ))}
        </ul>
      </section>

      {/* How it works */}
      <section id="how" className="reveal scroll-mt-24 space-y-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-metro">{L.howKicker}</p>
          <h2 className="font-display text-4xl font-extrabold leading-tight">{L.howTitle}</h2>
        </div>
        <ol className="stagger relative grid gap-4 md:grid-cols-4">
          <span aria-hidden className="absolute left-8 right-8 top-9 hidden h-1 rounded-full bg-gradient-to-r from-auto via-metro to-leaf md:block" />
          {STEPS.map((st, i) => (
            <li key={st.n} className="relative rounded-[22px] border border-line bg-card p-5">
              <span className="relative z-10 grid h-14 w-14 place-items-center rounded-2xl border-2 border-ink bg-paper text-2xl shadow-[3px_3px_0_0_var(--color-ink)]" aria-hidden>{st.emoji}</span>
              <p className="mt-3 text-xs font-extrabold text-metro">{L.step(st.n)}</p>
              <h3 className="font-display text-lg font-extrabold">{L.steps[i]?.title}</h3>
              <p className="mt-1 text-sm text-ink-soft">{L.steps[i]?.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Interactive sample */}
      <section id="demo" className="reveal grid scroll-mt-24 gap-8 rounded-[32px] bg-night p-6 text-on-night sm:p-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div className="space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#ffc861]">{L.demoKicker}</p>
          <h2 className="font-display text-4xl font-extrabold leading-tight">{L.demoTitle}</h2>
          <p className="opacity-80">{L.demoBody}</p>
          <Link href="/move" className="press inline-block rounded-full bg-auto px-5 py-2.5 font-extrabold text-on-auto">{L.demoCta}</Link>
        </div>
        <div className="space-y-3">
          <div role="radiogroup" aria-label={L.rideOption} className="grid gap-2">
            {SAMPLE.map((o, i) => (
              <button
                key={o.emoji}
                type="button"
                role="radio"
                aria-checked={pick === i}
                onClick={() => setPick(i)}
                className={`press flex items-center gap-3 rounded-2xl p-3 text-left ring-1 transition ${pick === i ? "bg-white text-[#1e1537] ring-white" : "bg-white/5 ring-white/15 hover:bg-white/10"}`}
              >
                <span aria-hidden className="text-2xl">{o.emoji}</span>
                <span className="flex-1">
                  <span className="block font-extrabold">{L.sample[i]?.mode} <span className={`ml-1 rounded-full px-2 py-0.5 text-[10px] ${i === 0 ? "bg-auto text-on-auto" : "bg-black/10"}`}>{L.sample[i]?.tag}</span></span>
                  <span className="block text-xs opacity-70">{o.min} {L.min} · {o.co2} kg CO₂</span>
                </span>
                <span className="font-display text-xl font-extrabold">₹{o.fare}</span>
              </button>
            ))}
          </div>
          <div key={pick} className="sj-pop rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
            <p className="text-sm font-semibold"><span aria-hidden>💡 </span>{L.sample[pick]?.why}</p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
              {[
                { l: L.fare, v: s.fare, max: 420, unit: "₹" },
                { l: L.minutes, v: s.min, max: 44, unit: "" },
                { l: L.co2kg, v: s.co2, max: 2.3, unit: "" },
              ].map((m) => (
                <div key={m.l}>
                  <div className="mx-auto flex h-20 w-8 items-end overflow-hidden rounded-lg bg-white/10">
                    <div className="w-full rounded-lg bg-gradient-to-t from-auto to-[#e0569b] transition-[height] duration-500" style={{ height: `${(m.v / m.max) * 100}%` }} />
                  </div>
                  <p className="mt-1 font-bold">{m.unit}{m.v}</p>
                  <p className="opacity-70">{m.l}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Explore India */}
      <section id="explore" className="reveal grid scroll-mt-24 gap-8 lg:grid-cols-[1fr_1fr] lg:items-center">
        <div className="space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-metro">{L.exploreKicker}</p>
          <h2 className="font-display text-4xl font-extrabold leading-tight">{L.exploreTitle(stats.states, stats.uts)} <span className="text-gradient">{L.exploreTitleEm}</span></h2>
          <p className="text-ink-soft">{L.exploreBody}</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {[
              ["💘", tr.shell.items.swipe.label, "/explore?tab=swipe"],
              ["🎡", tr.shell.items.spin.label, "/explore?tab=spin"],
              ["🧠", tr.shell.items.quiz.label, "/explore?tab=quiz"],
              ["🌦️", tr.shell.items.seasons.label, "/seasons"],
              ["🛂", tr.shell.items.passport.label, "/passport"],
              ["🎒", tr.shell.items.packing.label, "/packing"],
            ].map(([e, l, h]) => (
              <li key={h}>
                <Link href={h} className="press group flex items-center gap-3 rounded-2xl border border-line bg-card p-3 font-bold hover:border-ink">
                  <span aria-hidden className="text-2xl transition-transform group-hover:scale-125 group-hover:-rotate-12">{e}</span> {l}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <nav aria-label={L.statesAndUts} className="grid grid-cols-9 gap-1 sm:gap-1.5">
          {Array.from({ length: 63 }, (_, k) => {
            const t = byCell.get(`${Math.floor(k / 9)}:${k % 9}`);
            if (!t) return <span key={k} aria-hidden />;
            return (
              <Link
                key={t.id}
                href={`/explore?state=${t.id}`}
                title={stateName(tr, t)}
                aria-label={stateName(tr, t)}
                className={`sj-pop relative grid aspect-square place-items-center rounded-lg font-display text-[10px] font-extrabold transition-transform hover:z-10 hover:scale-125 sm:rounded-xl sm:text-xs ${t.ut ? "outline-2 outline-offset-[-3px] outline-dashed outline-white/70" : ""}`}
                style={{ background: regionColor(t.region), color: regionInk(t.region), ["--i" as string]: Math.abs(t.row - 3) + Math.abs(t.col - 4) }}
              >
                {t.code}
                {t.live ? <span aria-hidden className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-white ring-1 ring-black/30" /> : null}
              </Link>
            );
          })}
        </nav>
      </section>

      {/* Who it's for */}
      <section className="reveal space-y-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-metro">{L.builtKicker}</p>
          <h2 className="font-display text-4xl font-extrabold leading-tight">{L.builtTitle}</h2>
        </div>
        <ul className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PEOPLE.map((emoji, i) => (
            <li key={emoji} className="rounded-[22px] border border-line bg-card p-4">
              <span aria-hidden className="text-3xl">{emoji}</span>
              <h3 className="mt-2 font-display font-extrabold">{L.people[i]?.who}</h3>
              <p className="text-sm text-ink-soft">{L.people[i]?.what}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Trust */}
      <section className="reveal grid gap-6 rounded-[32px] border border-line bg-card p-6 sm:p-10 lg:grid-cols-[1fr_1.4fr] lg:items-center">
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-metro">{L.trustKicker}</p>
          <h2 className="font-display text-4xl font-extrabold leading-tight">{L.trustTitle}</h2>
          <p className="text-ink-soft">{L.trustBody}</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {L.trust.map((t) => (
            <li key={t.title} className="rounded-2xl bg-paper p-4">
              <p className="font-display font-extrabold">✓ {t.title}</p>
              <p className="mt-1 text-sm text-ink-soft">{t.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* FAQ */}
      <section id="faq" className="reveal scroll-mt-24 space-y-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-metro">{L.faqKicker}</p>
          <h2 className="font-display text-4xl font-extrabold leading-tight">{L.faqTitle}</h2>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          {L.faq.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-line bg-card p-4 open:border-ink open:shadow-[3px_3px_0_0_var(--color-auto)]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold">
                {f.q}
                <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-paper text-lg transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Final call to action */}
      <section className="reveal relative overflow-hidden rounded-[32px] bg-night p-8 text-center text-on-night sm:p-14">
        <div aria-hidden className="sj-blob -left-16 -top-16 h-64 w-64 bg-[#e0569b]" />
        <div aria-hidden className="sj-blob -bottom-20 -right-10 h-72 w-72 bg-[#00b894] [animation-delay:-7s]" />
        <div className="relative mx-auto max-w-2xl space-y-5">
          <h2 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">{L.ready} <span className="text-gradient">{tr.home.title}</span></h2>
          <p className="opacity-85">{L.readySub}</p>
          <div className="flex flex-wrap justify-center gap-3">
            {user ? (
              <Link href="/dashboard" className="press rounded-full bg-auto px-6 py-3.5 font-extrabold text-on-auto">{L.openDashboard}</Link>
            ) : (
              <>
                <button type="button" onClick={() => join("signup")} className="press rounded-full bg-auto px-6 py-3.5 font-extrabold text-on-auto">{L.createAccount}</button>
                <button type="button" onClick={() => join("login")} className="press rounded-full bg-white/10 px-6 py-3.5 font-bold ring-1 ring-white/25">{L.logIn}</button>
                <form action={continueAsGuest.bind(null, "/")}>
                  <button type="submit" className="press rounded-full bg-white/10 px-6 py-3.5 font-bold ring-1 ring-white/25">{L.guestPlain}</button>
                </form>
              </>
            )}
          </div>
          <p className="text-sm opacity-75">{tr.shell.madeWith} ♥ {tr.shell.by} <span className="font-extrabold">Team SuperNova</span></p>
        </div>
      </section>
    </div>
  );
}
