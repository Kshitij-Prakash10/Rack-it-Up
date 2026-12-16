"use client";

import { useState } from "react";
import { continueAsGuest } from "@/app/account/actions";
import { CountUp } from "../motion/CountUp";
import { AuthForm, Divider, GoogleButton } from "./AccountForm";

const PERKS = [
  { emoji: "🗺️", title: "All of India", body: "36 states & UTs, 190+ cities, food and festivals" },
  { emoji: "🚇", title: "Rides refereed", body: "Metro, bus, auto, cab ranked in 11 cities" },
  { emoji: "🛂", title: "Travel passport", body: "Collect stamps and badges as you go" },
  { emoji: "☁️", title: "Synced", body: "Bucket list & packing lists on every device" },
];

const FLOAT = ["🛺", "🏔️", "🌴", "🕌", "🐘", "🚆"];

/** First screen for new visitors: sign in, register, Google, or explore as a guest. */
export function Welcome({ accounts, google, stats }: { accounts: boolean; google: boolean; stats: { states: number; cities: number; live: number } }) {
  const [mode, setMode] = useState<"signup" | "login">("signup");

  return (
    <section className="relative -mt-2 grid overflow-hidden rounded-[32px] border border-line bg-card shadow-[0_40px_80px_-50px_rgba(30,21,55,0.6)] lg:grid-cols-[1.1fr_1fr]">
      {/* Brand side */}
      <div className="relative overflow-hidden bg-night p-7 text-on-night sm:p-10">
        <div aria-hidden className="sj-blob -left-20 -top-20 h-72 w-72 bg-[#f47230]" />
        <div aria-hidden className="sj-blob -bottom-24 right-0 h-80 w-80 bg-[#6a4ce2] [animation-delay:-5s]" />
        <div aria-hidden className="sj-blob left-1/3 top-1/2 h-56 w-56 bg-[#00b894] [animation-delay:-9s]" />
        {FLOAT.map((e, i) => (
          <span key={e} aria-hidden className="sj-float pointer-events-none absolute select-none text-3xl opacity-80" style={{ left: `${8 + ((i * 17) % 80)}%`, top: `${10 + ((i * 29) % 75)}%`, ["--i" as string]: i, ["--r" as string]: `${(i % 2 ? 1 : -1) * 8}deg` }}>
            {e}
          </span>
        ))}
        <div className="relative space-y-6">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold ring-1 ring-white/20">
            <span aria-hidden className="sj-live-dot h-2 w-2 rounded-full bg-[#00b894]" /> Welcome to SmartJourney AI
          </p>
          <h1 className="font-display text-4xl font-extrabold leading-[1.02] sm:text-6xl">
            Kahaan
            <br />
            <span className="text-gradient">jaana hai?</span>
          </h1>
          <p className="max-w-md text-base opacity-85 sm:text-lg">Plan trips in one sentence, get every ride refereed on price and safety, and discover all of India — with games along the way.</p>
          <dl className="grid max-w-md grid-cols-3 gap-2">
            {[
              { n: stats.states, l: "states & UTs" },
              { n: stats.cities, l: "places" },
              { n: stats.live, l: "cities priced" },
            ].map((x) => (
              <div key={x.l} className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
                <dd className="font-display text-3xl font-extrabold"><CountUp to={x.n} /></dd>
                <dt className="text-[11px] font-semibold uppercase tracking-wide opacity-75">{x.l}</dt>
              </div>
            ))}
          </dl>
          <ul className="stagger grid gap-2 sm:grid-cols-2">
            {PERKS.map((p) => (
              <li key={p.title} className="flex items-start gap-3 rounded-2xl bg-white/[0.07] p-3 ring-1 ring-white/10">
                <span aria-hidden className="text-2xl">{p.emoji}</span>
                <span>
                  <span className="block text-sm font-extrabold">{p.title}</span>
                  <span className="block text-xs opacity-75">{p.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Auth side */}
      <div lang="en" className="relative space-y-5 p-6 sm:p-10">
        <div role="tablist" aria-label="Account" className="grid grid-cols-2 rounded-full border border-line bg-paper p-1">
          {(["signup", "login"] as const).map((m) => (
            <button
              key={m}
              role="tab"
              type="button"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`press rounded-full py-2 text-sm font-extrabold transition ${mode === m ? "bg-ink text-paper shadow" : "text-ink-soft hover:text-ink"}`}
            >
              {m === "signup" ? "Register" : "Sign in"}
            </button>
          ))}
        </div>
        <div key={mode} className="sj-rise space-y-5">
          <div>
            <h2 className="font-display text-2xl font-extrabold">{mode === "signup" ? "Create your free account" : "Welcome back, traveller"}</h2>
            <p className="mt-1 text-sm text-ink-soft">{mode === "signup" ? "Takes 10 seconds. Your trips sync across devices." : "Pick up where you left off."}</p>
          </div>
          <GoogleButton enabled={google} />
          <Divider label={mode === "signup" ? "or register with a username" : "or sign in with a username"} />
          <AuthForm mode={mode} enabled={accounts} />
        </div>
        <Divider label="no account needed" />
        <form action={continueAsGuest.bind(null, "/")} className="grid gap-2 sm:grid-cols-2">
          <button type="submit" className="press rounded-full border-2 border-ink bg-auto px-4 py-3 font-extrabold text-on-auto shadow-[3px_3px_0_0_var(--color-ink)]">
            Explore as guest →
          </button>
          <button type="submit" formAction={continueAsGuest.bind(null, "/explore")} className="press rounded-full border border-line bg-card px-4 py-3 font-bold hover:border-ink">
            🗺️ Jump to Explore India
          </button>
        </form>
        <p className="text-center text-xs text-ink-soft">Guests can use every feature; your saves stay on this device.</p>
      </div>
    </section>
  );
}
