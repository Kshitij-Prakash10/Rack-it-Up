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

const PROMPTS = [
  "Airport to Indiranagar at 10 pm, 2 days, ₹3,000",
  "2 din Jaipur ghoomna hai, budget 4000",
  "Weekend in Goa under ₹5,000, beaches and food",
  "Varanasi ghats sunrise, 1 day, cheapest rides",
  "Mumbai: Gateway of India to Bandra at 9 pm",
];

const BENEFITS = [
  { emoji: "💸", title: "Spend less on every ride", body: "Metro, bus, auto, cab and walking ranked side by side on real fares, so the ₹40-vs-₹180 choice is obvious.", color: "var(--color-auto)" },
  { emoji: "🌙", title: "Safer at night", body: "After 21:00 long walks and late buses rank lower automatically — useful for students and solo women travellers.", color: "var(--color-metro)" },
  { emoji: "🗣️", title: "Plan in one sentence", body: "Type in English or Hinglish. We pull out days, budget, time and places, and build a priced day-by-day plan.", color: "var(--rg-south)" },
  { emoji: "🎚️", title: "Drag your budget", body: "Slide the budget and watch the plan re-optimise, with the exact rupees and minutes that changed.", color: "var(--rg-central)" },
  { emoji: "🤝", title: "Split the fare", body: "Find someone on the same leg within 20 minutes. First name only, public pickup points, report and block.", color: "var(--color-leaf)" },
  { emoji: "🌱", title: "See your CO₂", body: "Every option shows grams of CO₂ against taking a cab everywhere, so the green choice is visible.", color: "var(--rg-northeast)" },
  { emoji: "🗺️", title: "Explore all of India", body: "28 states and 8 union territories: food, festivals, best season, permits and must-see places.", color: "var(--rg-north)" },
  { emoji: "🎮", title: "Play to decide", body: "Swipe cities, spin the wheel, take the state quiz, stamp your travel passport and earn badges.", color: "var(--rg-islands)" },
  { emoji: "🎒", title: "Pack and plan smarter", body: "A season finder for every month and a packing list that adapts to weather, altitude and permits.", color: "var(--rg-west)" },
] as const;

const STEPS = [
  { n: "01", title: "Tell us the trip", body: "“2 days in Jaipur, ₹4,000, nothing after 10 pm.”", emoji: "💬" },
  { n: "02", title: "Get a priced plan", body: "Places, timings and every ride priced — totals added up in code, not guessed.", emoji: "📝" },
  { n: "03", title: "Pick the best ride", body: "Each leg ranked on ₹, minutes, traffic, safety and CO₂, with the reason.", emoji: "🚇" },
  { n: "04", title: "Split and go", body: "Share the auto or cab with someone on your route and pay per head.", emoji: "🤝" },
] as const;

const SAMPLE = [
  { mode: "Metro + Auto", emoji: "🚇", fare: 78, min: 44, co2: 0.4, tag: "Best pick", why: "Cheapest sensible option; the metro corridor is well lit after 21:00 and the auto covers only the last kilometre." },
  { mode: "Auto-rickshaw", emoji: "🛺", fare: 240, min: 39, co2: 1.1, tag: "Faster", why: "Door to door and 5 minutes faster, at about 3× the price. Uses the official notified meter tariff." },
  { mode: "Cab", emoji: "🚕", fare: 420, min: 36, co2: 2.3, tag: "~₹ est.", why: "Quickest and most comfortable, but the most expensive and the most CO₂. Split 2 ways it's about ₹210 each." },
] as const;

const PEOPLE = [
  { emoji: "🎓", who: "Students", what: "Stretch a small budget, travel safely late, and split rides with peers." },
  { emoji: "🧕", who: "Solo women", what: "Night-safe ranking, public pickup points and same-gender split filters." },
  { emoji: "👨‍👩‍👧", who: "Families", what: "Plan a weekend in one line and see the full cost before you go." },
  { emoji: "🧳", who: "First-time visitors", what: "Land in a new city and know which ride makes sense, and why." },
  { emoji: "🎒", who: "Backpackers", what: "Explore all 36 states and UTs, collect stamps, pack right for the season." },
] as const;

const TRUST = [
  { title: "₹0 commission", body: "We don't sell tickets or take a cut from any operator, so the ranking stays neutral." },
  { title: "Honest estimates", body: "Official tariffs where they exist; anything estimated is labelled ~₹ est. Traffic is “est. traffic”, never “live”." },
  { title: "Code does the maths", body: "Every rupee, minute and gram of CO₂ is computed in tested code. The AI only reads your sentence and explains." },
  { title: "Privacy first", body: "Guests store nothing on our servers. Accounts keep only what you save; Match shows first names only." },
] as const;

const FAQ = [
  { q: "Is SmartJourney AI free?", a: "Yes. There are no fees and no commission — we don't sell tickets." },
  { q: "Do I need an account?", a: "No. Every feature works as a guest. An account (username or Google) syncs your bucket list, travel passport, packing list and quiz score across devices." },
  { q: "Which cities have ride pricing?", a: "Bengaluru, Delhi, Mumbai, Hyderabad, Chennai, Kolkata, Jaipur, Agra, Varanasi, Goa and Mysuru. Explore India covers all 28 states and 8 union territories for discovery; ride pricing elsewhere is coming." },
  { q: "Is the traffic live?", a: "No — traffic is an estimate from a time-of-day model and is labelled “est. traffic”. Road distances come from OpenStreetMap routing." },
  { q: "Where do the fares come from?", a: "Official notified tariffs where available (for example auto meters and metro slabs). Bus and cab fares are estimated ranges and labelled ~₹ est." },
  { q: "Which languages can I use?", a: "The app speaks English, हिन्दी, ಕನ್ನಡ, தமிழ், తెలుగు and मराठी, and you can type trips in Hinglish." },
  { q: "Is ride-splitting real?", a: "Match shows how a split works using clearly labelled fictional demo profiles in Bengaluru. Always meet at public places and use your own judgement." },
  { q: "Can I speak instead of typing?", a: "Yes. Tap the 🎙️ mic next to the trip box, the Explore search or the packing list and just talk — in English, Hinglish or your language. It filters background noise, stops by itself when you pause, and you can review the text before sending. Works in Chrome, Edge and Safari; your browser's speech service turns the audio into text." },
  { q: "Does it work on my phone?", a: "Yes. It's built mobile-first, with touch-friendly drag, swipe and spin, and light and dark themes." },
] as const;

/** Cycles through example prompts like someone typing them (whole prompts, no typing, with reduced motion). */
function Typewriter() {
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
  }, [i, n]);
  return (
    <span>
      {PROMPTS[i].slice(0, n)}
      <span aria-hidden className="sj-type-caret ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[3px] bg-metro" />
    </span>
  );
}

function AuthCard({ accounts, google, user, mode, setMode }: { accounts: boolean; google: boolean; user: Props["user"]; mode: "signup" | "login"; setMode: (m: "signup" | "login") => void }) {
  if (user) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-5xl" aria-hidden>👋</p>
        <h2 className="font-display text-2xl font-extrabold">Welcome back, {user.name}</h2>
        <p className="text-sm text-ink-soft">You&apos;re signed in. Your saves are synced.</p>
        <Link href="/dashboard" className="press block rounded-full border-2 border-ink bg-auto px-5 py-3 font-extrabold text-on-auto shadow-[3px_3px_0_0_var(--color-ink)]">Open my dashboard →</Link>
        <Link href="/home" className="block text-sm font-bold text-metro hover:underline">Go to the home page</Link>
      </div>
    );
  }
  return (
    <div lang="en" className="space-y-4">
      <div role="tablist" aria-label="Account" className="grid grid-cols-2 rounded-full border border-line bg-paper p-1">
        {(["signup", "login"] as const).map((m) => (
          <button key={m} role="tab" type="button" aria-selected={mode === m} onClick={() => setMode(m)} className={`press rounded-full py-2 text-sm font-extrabold transition ${mode === m ? "bg-ink text-paper shadow" : "text-ink-soft hover:text-ink"}`}>
            {m === "signup" ? "Sign up" : "Log in"}
          </button>
        ))}
      </div>
      <div key={mode} className="sj-rise space-y-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold">{mode === "signup" ? "Create your free account" : "Welcome back"}</h2>
          <p className="text-sm text-ink-soft">{mode === "signup" ? "10 seconds. Syncs your trips across devices." : "Pick up right where you left off."}</p>
        </div>
        <GoogleButton enabled={google} />
        <Divider label={mode === "signup" ? "or sign up with a username" : "or log in with a username"} />
        <AuthForm mode={mode} enabled={accounts} />
      </div>
      <Divider label="no account needed" />
      <form action={continueAsGuest.bind(null, "/")} className="grid gap-2 sm:grid-cols-2">
        <button type="submit" className="press rounded-full border-2 border-ink bg-auto px-4 py-3 text-sm font-extrabold text-on-auto shadow-[3px_3px_0_0_var(--color-ink)]">Continue as guest →</button>
        <button type="submit" formAction={continueAsGuest.bind(null, "/explore")} className="press rounded-full border border-line bg-card px-4 py-3 text-sm font-bold hover:border-ink">🗺️ Explore India</button>
      </form>
    </div>
  );
}

export function Landing({ theme, accounts, google, user, stats, headlines, tiles }: Props) {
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
          <nav aria-label="Sections" className="hidden items-center gap-1 text-sm font-bold text-ink-soft lg:flex">
            {[["#benefits", "Benefits"], ["#how", "How it works"], ["#demo", "Live sample"], ["#explore", "Explore India"], ["#faq", "FAQ"]].map(([h, l]) => (
              <a key={h} href={h} className="rounded-full px-3 py-1.5 hover:bg-metro-soft hover:text-metro">{l}</a>
            ))}
          </nav>
          <div className="flex items-center gap-1.5">
            <LanguagePicker />
            <ThemeToggle initial={theme} />
            {user ? (
              <Link href="/dashboard" className="press hidden rounded-full bg-ink px-4 py-2 text-sm font-bold text-paper sm:inline-block">Dashboard</Link>
            ) : (
              <>
                <button type="button" onClick={() => join("login")} className="press hidden rounded-full border border-line bg-card px-4 py-2 text-sm font-bold hover:border-ink sm:inline-block">Log in</button>
                <button type="button" onClick={() => join("signup")} className="press whitespace-nowrap rounded-full bg-ink px-4 py-2 text-sm font-bold text-paper">Sign up</button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative grid items-start gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div aria-hidden className="sj-blob -left-24 -top-10 h-80 w-80 bg-[#f47230]" />
        <div aria-hidden className="sj-blob right-1/3 top-40 h-72 w-72 bg-[#6a4ce2] [animation-delay:-6s]" />
        <div className="relative space-y-6 pt-4">
          <p className="inline-flex flex-wrap items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs font-bold">
            <span aria-hidden className="sj-live-dot h-2 w-2 rounded-full bg-leaf" /> AI for Everyday India · free · no commission
          </p>
          <h1 className="font-display font-extrabold leading-[0.9] tracking-tight">
            <span className="block text-[clamp(3rem,9vw,6.5rem)]">Smart</span>
            <span className="block text-[clamp(3rem,9vw,6.5rem)] text-gradient">Journey</span>
            <span className="mt-1 inline-flex items-center gap-3 text-[clamp(2rem,5vw,3.5rem)]">
              AI
              <span className="rounded-2xl bg-ink px-3 py-1 text-[0.45em] font-bold text-paper">Plan · Move · Match</span>
            </span>
          </h1>
          <p className="text-2xl font-bold sm:text-3xl" aria-live="off">
            <span key={lang} lang={headlines[lang].locale} className="sj-rise inline-block text-metro">{headlines[lang].text}</span>
            <span className="ml-2 align-middle text-xs font-semibold text-ink-soft">({headlines[lang].name})</span>
          </p>
          <p className="max-w-xl text-lg leading-relaxed text-ink-soft">
            Your neutral travel referee for India. Plan a trip in one sentence, see which ride is cheapest and sensible right now — metro, bus, auto, cab or walking — and why. Split the fare, and explore all 36 states and union territories along the way.
          </p>
          <div className="rounded-2xl border-2 border-ink bg-card p-4 shadow-[4px_4px_0_0_var(--color-metro)]">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">Just type it like you&apos;d say it</p>
            <p className="mt-1 min-h-[1.75rem] font-display text-lg font-bold">“<Typewriter />”</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => join("signup")} className="press rounded-full border-2 border-ink bg-auto px-6 py-3.5 font-extrabold text-on-auto shadow-[4px_4px_0_0_var(--color-ink)]">Get started free →</button>
            <a href="#demo" className="press rounded-full border border-line bg-card px-6 py-3.5 font-bold hover:border-ink">See a live sample</a>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-ink-soft">
            <li>✓ {stats.live} cities with ride pricing</li>
            <li>✓ 6 languages + Hinglish</li>
            <li>✓ Works without an account</li>
            <li>✓ 🎙️ Speak instead of typing</li>
          </ul>
        </div>

        <div id="join" className="relative scroll-mt-24 rounded-[28px] border-2 border-ink bg-card p-6 shadow-[8px_8px_0_0_var(--color-ink)] sm:p-8">
          <span aria-hidden className="absolute -right-3 -top-3 rotate-6 rounded-full bg-[#e0569b] px-3 py-1 text-xs font-extrabold text-white shadow">Free forever</span>
          <AuthCard accounts={accounts} google={google} user={user} mode={mode} setMode={setMode} />
        </div>
      </section>

      {/* Stats */}
      <section aria-label="SmartJourney in numbers" className="reveal">
        <dl className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { n: stats.states, l: "states" },
            { n: stats.uts, l: "union territories" },
            { n: stats.places, l: "cities & places" },
            { n: stats.live, l: "cities priced" },
            { n: 5, l: "ways to travel" },
            { n: 0, l: "commission", prefix: "₹" },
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
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-metro">What you get</p>
          <h2 className="font-display text-4xl font-extrabold leading-tight">Everything a traveller in India needs, <span className="text-gradient">in one place.</span></h2>
        </div>
        <ul className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((b) => (
            <li key={b.title}>
              <TiltCard className="h-full rounded-[22px]">
                <div className="group relative h-full overflow-hidden rounded-[22px] border border-line bg-card p-5">
                  <span aria-hidden className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-20 transition-transform duration-500 group-hover:scale-150" style={{ background: b.color }} />
                  <span aria-hidden className="relative grid h-12 w-12 place-items-center rounded-2xl text-2xl" style={{ background: `color-mix(in oklab, ${b.color} 22%, transparent)` }}>{b.emoji}</span>
                  <h3 className="relative mt-3 font-display text-lg font-extrabold">{b.title}</h3>
                  <p className="relative mt-1 text-sm leading-relaxed text-ink-soft">{b.body}</p>
                </div>
              </TiltCard>
            </li>
          ))}
        </ul>
      </section>

      {/* How it works */}
      <section id="how" className="reveal scroll-mt-24 space-y-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-metro">How it works</p>
          <h2 className="font-display text-4xl font-extrabold leading-tight">From one sentence to the smartest ride.</h2>
        </div>
        <ol className="stagger relative grid gap-4 md:grid-cols-4">
          <span aria-hidden className="absolute left-8 right-8 top-9 hidden h-1 rounded-full bg-gradient-to-r from-auto via-metro to-leaf md:block" />
          {STEPS.map((st) => (
            <li key={st.n} className="relative rounded-[22px] border border-line bg-card p-5">
              <span className="relative z-10 grid h-14 w-14 place-items-center rounded-2xl border-2 border-ink bg-paper text-2xl shadow-[3px_3px_0_0_var(--color-ink)]" aria-hidden>{st.emoji}</span>
              <p className="mt-3 text-xs font-extrabold text-metro">STEP {st.n}</p>
              <h3 className="font-display text-lg font-extrabold">{st.title}</h3>
              <p className="mt-1 text-sm text-ink-soft">{st.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Interactive sample */}
      <section id="demo" className="reveal grid scroll-mt-24 gap-8 rounded-[32px] bg-night p-6 text-on-night sm:p-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div className="space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#ffc861]">Sample decision · tap a ride</p>
          <h2 className="font-display text-4xl font-extrabold leading-tight">MG Road → Indiranagar at 9:40 pm</h2>
          <p className="opacity-80">This is how Move explains a choice. Tap each option to see why it ranks where it does. (Sample numbers for illustration; the app computes live estimates for your own trip.)</p>
          <Link href="/move" className="press inline-block rounded-full bg-auto px-5 py-2.5 font-extrabold text-on-auto">Compare your own ride →</Link>
        </div>
        <div className="space-y-3">
          <div role="radiogroup" aria-label="Ride option" className="grid gap-2">
            {SAMPLE.map((o, i) => (
              <button
                key={o.mode}
                type="button"
                role="radio"
                aria-checked={pick === i}
                onClick={() => setPick(i)}
                className={`press flex items-center gap-3 rounded-2xl p-3 text-left ring-1 transition ${pick === i ? "bg-white text-[#1e1537] ring-white" : "bg-white/5 ring-white/15 hover:bg-white/10"}`}
              >
                <span aria-hidden className="text-2xl">{o.emoji}</span>
                <span className="flex-1">
                  <span className="block font-extrabold">{o.mode} <span className={`ml-1 rounded-full px-2 py-0.5 text-[10px] ${i === 0 ? "bg-auto text-on-auto" : "bg-black/10"}`}>{o.tag}</span></span>
                  <span className="block text-xs opacity-70">{o.min} min · {o.co2} kg CO₂</span>
                </span>
                <span className="font-display text-xl font-extrabold">₹{o.fare}</span>
              </button>
            ))}
          </div>
          <div key={pick} className="sj-pop rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
            <p className="text-sm font-semibold"><span aria-hidden>💡 </span>{s.why}</p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
              {[
                { l: "Fare", v: s.fare, max: 420, unit: "₹" },
                { l: "Minutes", v: s.min, max: 44, unit: "" },
                { l: "CO₂ kg", v: s.co2, max: 2.3, unit: "" },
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
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-metro">Explore India</p>
          <h2 className="font-display text-4xl font-extrabold leading-tight">{stats.states} states. {stats.uts} UTs. <span className="text-gradient">Endless trips.</span></h2>
          <p className="text-ink-soft">Tap any tile to open the state: capital, languages, best season, signature food, festivals, permits and the places worth your time. Then play your way to a decision.</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {[
              ["💘", "Swipe cities", "/explore?tab=swipe"],
              ["🎡", "Spin the wheel", "/explore?tab=spin"],
              ["🧠", "State quiz", "/explore?tab=quiz"],
              ["🌦️", "Season finder", "/seasons"],
              ["🛂", "Travel passport", "/passport"],
              ["🎒", "Packing list", "/packing"],
            ].map(([e, l, h]) => (
              <li key={h}>
                <Link href={h} className="press group flex items-center gap-3 rounded-2xl border border-line bg-card p-3 font-bold hover:border-ink">
                  <span aria-hidden className="text-2xl transition-transform group-hover:scale-125 group-hover:-rotate-12">{e}</span> {l}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <nav aria-label="States and union territories" className="grid grid-cols-9 gap-1 sm:gap-1.5">
          {Array.from({ length: 63 }, (_, k) => {
            const t = byCell.get(`${Math.floor(k / 9)}:${k % 9}`);
            if (!t) return <span key={k} aria-hidden />;
            return (
              <Link
                key={t.id}
                href={`/explore?state=${t.id}`}
                title={t.name}
                aria-label={t.name}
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
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-metro">Built for</p>
          <h2 className="font-display text-4xl font-extrabold leading-tight">Everyday travellers across India.</h2>
        </div>
        <ul className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PEOPLE.map((p) => (
            <li key={p.who} className="rounded-[22px] border border-line bg-card p-4">
              <span aria-hidden className="text-3xl">{p.emoji}</span>
              <h3 className="mt-2 font-display font-extrabold">{p.who}</h3>
              <p className="text-sm text-ink-soft">{p.what}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Trust */}
      <section className="reveal grid gap-6 rounded-[32px] border border-line bg-card p-6 sm:p-10 lg:grid-cols-[1fr_1.4fr] lg:items-center">
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-metro">Why trust us</p>
          <h2 className="font-display text-4xl font-extrabold leading-tight">A referee, not a reseller.</h2>
          <p className="text-ink-soft">We&apos;re upfront about what&apos;s official, what&apos;s estimated and what&apos;s demo data — always.</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {TRUST.map((t) => (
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
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-metro">FAQ</p>
          <h2 className="font-display text-4xl font-extrabold leading-tight">Questions, answered.</h2>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          {FAQ.map((f) => (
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
          <h2 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Ready? <span className="text-gradient">Kahaan jaana hai?</span></h2>
          <p className="opacity-85">Join free in seconds, or jump straight in as a guest.</p>
          <div className="flex flex-wrap justify-center gap-3">
            {user ? (
              <Link href="/dashboard" className="press rounded-full bg-auto px-6 py-3.5 font-extrabold text-on-auto">Open my dashboard →</Link>
            ) : (
              <>
                <button type="button" onClick={() => join("signup")} className="press rounded-full bg-auto px-6 py-3.5 font-extrabold text-on-auto">Create free account</button>
                <button type="button" onClick={() => join("login")} className="press rounded-full bg-white/10 px-6 py-3.5 font-bold ring-1 ring-white/25">Log in</button>
                <form action={continueAsGuest.bind(null, "/")}>
                  <button type="submit" className="press rounded-full bg-white/10 px-6 py-3.5 font-bold ring-1 ring-white/25">Continue as guest</button>
                </form>
              </>
            )}
          </div>
          <p className="text-sm opacity-75">Made with ♥ by <span className="font-extrabold">Team SuperNova</span></p>
        </div>
      </section>
    </div>
  );
}
