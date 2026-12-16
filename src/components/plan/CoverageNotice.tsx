"use client";

import Link from "next/link";
import type { City } from "@/lib/schemas";
import { CITY_INFO } from "@/lib/seed/cities";
import { CITY_EMOJI, LIVE_CITIES } from "../CityChips";

export interface CoverageDetails {
  place: string;
  stateId: string;
  stateName: string;
  suggestions: City[];
}

export function readCoverage(details: Record<string, unknown> | null | undefined): CoverageDetails | null {
  if (!details || typeof details.place !== "string" || typeof details.stateId !== "string" || typeof details.stateName !== "string") return null;
  const suggestions = Array.isArray(details.suggestions) ? details.suggestions.filter((c): c is City => typeof c === "string" && c in CITY_INFO) : [];
  return { place: details.place, stateId: details.stateId, stateName: details.stateName, suggestions };
}

/** Shown instead of a misleading plan when the trip names a place we can't price yet. */
export function CoverageNotice({ hit, message }: { hit: CoverageDetails; message: string }) {
  const first = hit.suggestions.length ? hit.suggestions : LIVE_CITIES;
  return (
    <section role="alert" className="sj-rise relative overflow-hidden rounded-[22px] border-2 border-ink bg-card p-5 shadow-[5px_5px_0_0_var(--color-auto)]">
      <div aria-hidden className="sj-blob -right-10 -top-10 h-40 w-40 bg-metro" />
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">Honest coverage</p>
      <h2 className="mt-1 text-2xl font-extrabold leading-tight">
        🗺️ {hit.place === hit.stateName ? hit.place : `${hit.place}, ${hit.stateName}`} isn&apos;t covered for ride pricing yet
      </h2>
      <p className="mt-2 max-w-prose text-sm leading-relaxed text-ink-soft">{message}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={`/explore?state=${encodeURIComponent(hit.stateId)}`} className="press rounded-full bg-night px-4 py-2 text-sm font-bold text-on-night hover:bg-metro">
          Explore {hit.stateName} →
        </Link>
      </div>
      <p className="mt-4 text-xs font-bold uppercase tracking-[0.12em] text-ink-soft">{hit.suggestions.length ? "Plan here instead" : "Or plan a covered city"}</p>
      <div className="stagger mt-2 flex flex-wrap gap-1.5">
        {first.map((c) => (
          <Link
            key={c}
            href={`/plan?q=${encodeURIComponent(`2 days in ${CITY_INFO[c].label}, budget 4000`)}`}
            className="press rounded-full border border-metro/30 bg-metro-soft px-3 py-1 text-sm font-bold text-metro hover:border-metro"
          >
            <span aria-hidden>{CITY_EMOJI[c]}</span> {CITY_INFO[c].label}
          </Link>
        ))}
      </div>
    </section>
  );
}
