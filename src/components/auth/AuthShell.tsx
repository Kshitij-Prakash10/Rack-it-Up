"use client";

import Link from "next/link";
import { LogoMark } from "@/components/site/Logo";
import { LoginForm } from "./LoginForm";
import { SignupForm } from "./SignupForm";

const JOURNEY_HIGHLIGHTS = [
  {
    step: "Plan",
    title: "One sentence → full itinerary",
    desc: "Budget-first day plans built in Hinglish or English with live cost recalculation.",
    dot: "bg-auto",
  },
  {
    step: "Move",
    title: "Metro vs bus vs auto vs cab",
    desc: "Ranked by ₹, minutes, traffic and CO2 — with night safety rules after 21:00.",
    dot: "bg-metro",
  },
  {
    step: "Match",
    title: "Split the fare, not your safety",
    desc: "Find verified-style student peers on your leg with public pickup points.",
    dot: "bg-leaf",
  },
] as const;

export function AuthShell({ mode }: { mode: "login" | "signup" }) {
  return (
    <div className="mx-auto w-full max-w-5xl py-2 sm:py-6">
      <div className="grid overflow-hidden rounded-[28px] border border-line bg-card shadow-[0_24px_60px_-24px_rgba(30,21,55,0.22)] lg:grid-cols-[1.02fr_1.18fr]">
        {/* Left brand & transit-map hero panel */}
        <aside className="relative flex flex-col justify-between overflow-hidden bg-ink p-7 text-white sm:p-10">
          {/* Decorative transit SVG routes */}
          <svg
            aria-hidden
            viewBox="0 0 420 520"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.16]"
            preserveAspectRatio="xMidYMid slice"
          >
            <path d="M-20 110 C 90 110, 120 220, 240 220 S 360 120, 440 120" fill="none" stroke="#ffc93c" strokeWidth="6" strokeLinecap="round" strokeDasharray="4 14" />
            <path d="M-10 380 C 110 340, 160 280, 260 280 S 350 410, 450 380" fill="none" stroke="#6b2fa0" strokeWidth="8" strokeLinecap="round" />
            <path d="M60 -10 C 80 140, 210 150, 210 300 S 290 460, 320 540" fill="none" stroke="#1e8a4c" strokeWidth="5" strokeLinecap="round" />
            <circle cx="240" cy="220" r="10" fill="#ffc93c" />
            <circle cx="260" cy="280" r="9" fill="#ffffff" />
            <circle cx="210" cy="300" r="8" fill="#1e8a4c" />
          </svg>

          {/* Subtle radial glow */}
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-metro/35 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-auto/20 blur-3xl"
          />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <LogoMark className="h-10 w-10" />
              <div>
                <p className="font-display text-xl font-extrabold leading-none tracking-tight">
                  SmartJourney<span className="text-auto"> AI</span>
                </p>
                <p className="mt-1 text-xs font-medium uppercase tracking-[0.14em] text-white/60">
                  Plan → Move → Match
                </p>
              </div>
            </div>

            <h1 className="font-display mt-8 text-3xl font-extrabold leading-[1.06] sm:text-[2.45rem]">
              {mode === "signup"
                ? "Travel smarter across every rupee."
                : "Welcome back, traveller."}
            </h1>
            <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-white/75">
              {mode === "signup"
                ? "Create your free account to unlock budget-first itineraries, honest mode rankings, and safe ride-splitting."
                : "Log in to pick up your trip plans, compare daily commutes, and split fares with peers on the same leg."}
            </p>

            {/* Transit-line feature list */}
            <ol className="relative mt-8 space-y-5 pl-7">
              <div
                aria-hidden
                className="absolute bottom-3 left-[9px] top-3 w-[3px] rounded-full bg-white/15"
              />
              {JOURNEY_HIGHLIGHTS.map((item) => (
                <li key={item.step} className="relative">
                  <span
                    aria-hidden
                    className={`absolute -left-7 top-1 h-5 w-5 rounded-full border-[3px] border-ink ${item.dot}`}
                  />
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-auto">
                    {item.step}
                  </p>
                  <p className="font-display mt-0.5 text-[16px] font-bold leading-snug text-white">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-white/68">
                    {item.desc}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          <div className="relative z-10 mt-8 flex flex-wrap items-center gap-2 border-t border-white/12 pt-5 text-xs text-white/70">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 font-medium text-white">
              <span aria-hidden className="h-2 w-2 rounded-full bg-[#38c172]" />
              Now in Bengaluru
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-1">
              Local demo auth · No spam
            </span>
          </div>
        </aside>

        {/* Right form panel */}
        <section className="flex flex-col justify-center p-6 sm:p-10">
          {/* Segmented switcher */}
          <div className="mb-7 flex items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="inline-flex rounded-full border border-line bg-paper p-1"
            >
              <Link
                href="/login"
                role="tab"
                aria-selected={mode === "login"}
                className={`rounded-full px-5 py-2 text-sm font-bold transition-all ${
                  mode === "login"
                    ? "bg-ink text-white shadow-sm"
                    : "text-ink-soft hover:text-ink"
                }`}
              >
                Log in
              </Link>
              <Link
                href="/signup"
                role="tab"
                aria-selected={mode === "signup"}
                className={`rounded-full px-5 py-2 text-sm font-bold transition-all ${
                  mode === "signup"
                    ? "bg-metro text-white shadow-sm"
                    : "text-ink-soft hover:text-ink"
                }`}
              >
                Sign up
              </Link>
            </div>

            <span className="hidden rounded-full bg-auto/25 px-3 py-1 text-xs font-semibold text-ink sm:inline-flex">
              {mode === "signup" ? "Takes 30 sec" : "Welcome back"}
            </span>
          </div>

          {mode === "login" ? <LoginForm /> : <SignupForm />}
        </section>
      </div>
    </div>
  );
}
