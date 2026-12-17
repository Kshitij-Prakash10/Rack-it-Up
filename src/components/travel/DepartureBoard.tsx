"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { lessMotion } from "@/components/motion/lessMotion";
import { useI18n } from "@/i18n/client";

export interface BoardRow {
  id: string;
  name: string;
  landmarks: number;
  places: number;
  move: boolean;
  match: boolean;
}

const ROWS = 4;
const WIDTH = 12;
const TICK_MS = 3200;

/** One split-flap cell; re-keyed on change so the flip replays. */
function Flap({ ch, delay }: { ch: string; delay: number }) {
  return (
    <span className="relative inline-grid h-[1.9em] w-[1.15em] place-items-center overflow-hidden rounded-[4px] bg-[#352a5c] font-display text-[0.95em] font-extrabold uppercase text-auto shadow-[inset_0_-1px_0_rgba(0,0,0,0.45)] [perspective:200px]">
      <span key={ch} className="sj-flap block" style={{ animationDelay: `${delay}ms` }}>{ch === " " ? "\u00a0" : ch}</span>
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/45" />
    </span>
  );
}

function pad(text: string): string[] {
  const chars = Array.from(text.length > WIDTH ? `${text.slice(0, WIDTH - 1)}…` : text);
  while (chars.length < WIDTH) chars.push(" ");
  return chars;
}

/** Split-flap departures board that cycles through every city we can plan in. */
export function DepartureBoard({
  rows,
  totalLandmarks,
  totalPlaces,
  matchCities,
}: {
  rows: readonly BoardRow[];
  totalLandmarks?: number;
  totalPlaces?: number;
  matchCities?: number;
}) {
  const { t } = useI18n();
  const T = t.travel;
  const [start, setStart] = useState(0);

  useEffect(() => {
    if (lessMotion() || rows.length <= ROWS) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") setStart((s) => (s + 1) % rows.length);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [rows.length]);

  const shown = Array.from({ length: Math.min(ROWS, rows.length) }, (_, i) => rows[(start + i) % rows.length]);
  const landmarksSum = totalLandmarks ?? rows.reduce((s, r) => s + r.landmarks, 0);
  const placesSum = totalPlaces ?? rows.reduce((s, r) => s + r.places, 0);
  const matchCount = matchCities ?? rows.filter((r) => r.match).length;

  return (
    <section aria-labelledby="board-heading" className="overflow-hidden rounded-[28px] bg-night text-on-night shadow-[0_24px_60px_-30px_rgba(30,21,55,0.6)]">
      <div className="flex flex-wrap items-end justify-between gap-3 px-5 pt-6 sm:px-8">
        <div>
          <h2 id="board-heading" className="font-display text-2xl font-extrabold sm:text-3xl">{T.boardTitle(rows.length)}</h2>
          <p className="mt-1 max-w-xl text-sm text-on-night/70">{T.boardNote}</p>
        </div>
        <Link href="/move" className="press rounded-full bg-auto px-4 py-2 text-sm font-bold text-on-auto">{T.boardCta}</Link>
      </div>

      <div className="mt-5 overflow-x-auto px-3 pb-4 sm:px-6">
        <table className="w-full border-separate border-spacing-y-1.5 text-left">
          <thead>
            <tr className="text-xs font-semibold text-on-night/60">
              <th className="px-2 font-semibold">{T.dest}</th>
              <th className="px-2 text-right font-semibold">{T.landmarks}</th>
              <th className="hidden px-2 text-right font-semibold sm:table-cell">{T.places}</th>
              <th className="hidden px-2 font-semibold sm:table-cell">{T.tools}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={`${r.id}-${i}`} className="group bg-white/[0.04] transition-colors hover:bg-white/[0.09]">
                <td className="rounded-l-xl px-2 py-2.5">
                  <Link
                    href={`/move?city=${r.id}`}
                    className="inline-flex flex-col gap-1.5 focus-visible:outline-2 focus-visible:outline-auto"
                    aria-label={`${r.name}: compare rides`}
                  >
                    <span className="inline-flex gap-[2px] text-[13px] min-[400px]:text-[15px] sm:gap-[3px] sm:text-[17px]" aria-hidden>
                      {pad(r.name).map((ch, j) => <Flap key={j} ch={ch} delay={j * 35 + i * 90} />)}
                    </span>
                    <span className="sr-only">{r.name}</span>
                  </Link>
                  {/* Mobile quick-launch pills below city name */}
                  <div className="mt-1.5 flex flex-wrap gap-1 text-[11px] font-bold sm:hidden">
                    <Link href={`/plan?q=${encodeURIComponent(`2 days in ${r.name}, ₹3000 budget`)}`} className="rounded-full bg-auto/90 px-2 py-0.5 text-on-auto">
                      {t.nav.plan}
                    </Link>
                    {r.move ? (
                      <Link href={`/move?city=${r.id}`} className="rounded-full bg-metro px-2 py-0.5 text-white">
                        {t.nav.move}
                      </Link>
                    ) : null}
                    {r.match ? (
                      <Link href="/match" className="rounded-full bg-leaf px-2 py-0.5 text-white">
                        {t.nav.match} · demo
                      </Link>
                    ) : null}
                  </div>
                </td>
                <td className="rounded-r-xl px-2 text-right font-display text-lg font-extrabold tabular-nums sm:rounded-none">{r.landmarks}</td>
                <td className="hidden px-2 text-right font-display text-lg font-extrabold tabular-nums sm:table-cell">{r.places}</td>
                <td className="hidden rounded-r-xl px-2 sm:table-cell">
                  <span className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                    <Link
                      href={`/plan?q=${encodeURIComponent(`2 days in ${r.name}, ₹3000 budget`)}`}
                      className="rounded-full bg-auto/90 px-2.5 py-0.5 text-on-auto transition-transform hover:scale-105"
                    >
                      {t.nav.plan}
                    </Link>
                    {r.move ? (
                      <Link
                        href={`/move?city=${r.id}`}
                        className="rounded-full bg-metro px-2.5 py-0.5 text-white transition-transform hover:scale-105"
                      >
                        {t.nav.move}
                      </Link>
                    ) : null}
                    {r.match ? (
                      <Link
                        href="/match"
                        className="rounded-full bg-leaf px-2.5 py-0.5 text-white transition-transform hover:scale-105"
                      >
                        {t.nav.match} · demo
                      </Link>
                    ) : null}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Honest-scope summary absorbed from CoverageSection */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-5 py-3 text-xs text-on-night/75 sm:px-8">
        <span>
          <strong className="text-on-night">{rows.length} cities</strong> with Plan &amp; Move ·{" "}
          <strong className="text-on-night">{landmarksSum}</strong> landmarks ·{" "}
          <strong className="text-on-night">{placesSum}</strong> places
        </span>
        <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-auto">
          Match pilot: {matchCount} {matchCount === 1 ? "city" : "cities"} (Bengaluru · demo data — fictional)
        </span>
      </div>

      {/* The full list, clickable and accessible for anyone who wants every city at once. */}
      <details className="border-t border-white/10 px-5 py-3 text-sm sm:px-8">
        <summary className="cursor-pointer font-bold text-on-night/80 hover:text-auto">{T.allCities(rows.length)}</summary>
        <ul className="mt-3 flex flex-wrap gap-1.5 pb-2">
          {rows.map((r) => (
            <li key={r.id}>
              <Link
                href={`/move?city=${r.id}`}
                className="inline-block rounded-full border border-white/15 px-2.5 py-1 text-xs font-semibold transition-colors hover:border-auto hover:text-auto"
              >
                {r.name} <span className="text-on-night/55">· {T.landmarksShort(r.landmarks)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
