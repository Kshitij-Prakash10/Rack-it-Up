"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/client";
import { LogoMark } from "./Logo";

const PRODUCT = [
  { href: "/explore", label: "Explore India", note: "36 states & UTs" },
  { href: "/plan", label: "Plan", note: "one sentence → days" },
  { href: "/move", label: "Move", note: "11 cities ranked" },
  { href: "/match", label: "Match", note: "split the ride" },
];

const PLAY = [
  { href: "/seasons", label: "Season finder" },
  { href: "/passport", label: "Travel passport" },
  { href: "/packing", label: "Packing list" },
  { href: "/explore?tab=swipe", label: "Swipe destinations" },
  { href: "/explore?tab=spin", label: "Spin the wheel" },
  { href: "/explore?tab=quiz", label: "Guess the state quiz" },
];

export function Footer() {
  const { t } = useI18n();
  const f = t.footer;
  return (
    <footer className="relative mt-20 overflow-hidden border-t border-line bg-card/60">
      <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-auto via-metro to-leaf" />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-2">
            <LogoMark />
            <span className="font-display text-lg font-extrabold">
              SmartJourney<span className="text-metro"> AI</span>
            </span>
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-soft">
            The neutral, budget-first travel referee for everyday India. Code owns every rupee, minute and gram of CO₂; the AI only reads your request and explains the pick.
          </p>
          <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-leaf/25 bg-leaf-soft px-3 py-1 text-xs font-bold text-leaf">
            <span aria-hidden className="sj-live-dot h-2 w-2 rounded-full bg-leaf" /> ₹0 commission · no tickets sold
          </p>
        </div>
        <nav aria-label="Product">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">Travel tools</p>
          <ul className="mt-3 space-y-2 text-sm">
            {PRODUCT.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="group inline-flex items-baseline gap-2 font-semibold text-ink hover:text-metro">
                  <span className="transition-transform group-hover:translate-x-0.5">{l.label}</span>
                  <span className="text-xs font-normal text-ink-soft">{l.note}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Play">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">Play &amp; discover</p>
          <ul className="mt-3 space-y-2 text-sm">
            {PLAY.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="font-semibold text-ink hover:text-metro">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto max-w-6xl space-y-2 px-4 py-5 text-xs leading-relaxed text-ink-soft">
          <p>
            {f.routing} © <a className="underline hover:text-metro" href="https://www.openstreetmap.org/copyright">{f.contributors}</a> (OSRM) · {f.weather}:{" "}
            <a className="underline hover:text-metro" href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0) · {f.tiles} ©{" "}
            <a className="underline hover:text-metro" href="https://www.openstreetmap.org/copyright">{f.contributors}</a> · {f.fares}
          </p>
          <p>{f.honesty}</p>
          <p>Explore India facts are general travel information for inspiration; check timings, permits and advisories before you go.</p>
          {f.serverEnglish ? <p>{f.serverEnglish}</p> : null}
        </div>
      </div>
      <div className="border-t border-line bg-paper/60">
        <p className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-2 px-4 py-4 text-center text-sm font-semibold text-ink-soft">
          <span>© 2026 SmartJourney AI</span>
          <span aria-hidden>·</span>
          <span>
            Made with <span aria-hidden className="inline-block animate-pulse text-[#e0569b]">♥</span> by{" "}
            <span className="text-gradient font-display text-base font-extrabold">Team SuperNova</span> <span aria-hidden>✦</span>
          </span>
        </p>
      </div>
    </footer>
  );
}
