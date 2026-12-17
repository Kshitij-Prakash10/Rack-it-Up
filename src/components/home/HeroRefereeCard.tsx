"use client";

import Link from "next/link";
import { addTransitionType, startTransition, useState, ViewTransition } from "react";
import { useI18n } from "@/i18n/client";
import { formatCo2, formatInrRange, formatMinutes } from "../format";
import { ModeIcon, MoonIcon, RainIcon, SunIcon } from "../icons";
import { FareMeter } from "../ui";
import type { HeroScenario, ScenarioId } from "./heroScenarios";

const TABS: ReadonlyArray<{ id: ScenarioId; label: string }> = [
  { id: "day", label: "Afternoon" },
  { id: "night", label: "Night" },
  { id: "rain", label: "Rain" },
];

function TabIcon({ id }: { id: ScenarioId }) {
  if (id === "night") return <MoonIcon size={14} />;
  if (id === "rain") return <RainIcon size={14} />;
  return <SunIcon size={14} />;
}

/**
 * Interactive hero referee card on /home.
 * Uses real server-computed scenarios from compareLeg (cached OSRM, no hard-coded fares).
 */
export function HeroRefereeCard({
  scenarios,
  routeLabel,
  tryMoveLabel,
  bestLabel,
  estLabel,
}: {
  scenarios: Record<ScenarioId, HeroScenario>;
  routeLabel: string;
  tryMoveLabel: string;
  bestLabel: string;
  estLabel: string;
}) {
  const { t } = useI18n();
  const [active, setActive] = useState<ScenarioId>("night");
  const [announcement, setAnnouncement] = useState("");
  const current = scenarios[active];

  function selectScenario(next: ScenarioId) {
    if (next === active) return;
    const winner = scenarios[next].options.find((o) => o.winner);
    startTransition(() => {
      addTransitionType("rerank");
      setActive(next);
      if (winner) {
        setAnnouncement(`${winner.label} is first for ${next}: ${scenarios[next].reason}`);
      }
    });
  }

  return (
    <aside
      aria-label="Sample route, real scoring"
      className={`relative overflow-hidden rounded-[24px] border p-4 shadow-[var(--lift-soft)] transition-colors duration-300 sm:p-5 ${
        active === "night"
          ? "border-metro/35 bg-paper"
          : active === "rain"
            ? "border-metro/30 bg-metro-soft/35"
            : "border-[var(--line-soft)] bg-paper/95"
      }`}
    >
      {/* Decorative weather overlay for Rain — aria-hidden, stops under reduced motion */}
      {active === "rain" ? (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          {[18, 42, 68, 86].map((left, i) => (
            <span
              key={left}
              className="sj-rain-streak absolute top-0 h-14 w-[2px] rounded-full bg-metro/35"
              style={{ left: `${left}%`, animationDelay: `${i * 140}ms` }}
            />
          ))}
        </div>
      ) : null}

      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div>
          <p className="text-xs font-semibold text-metro">
            Sample route, real scoring · fares {estLabel}
          </p>
          <p className="font-display text-base font-extrabold text-ink">
            {routeLabel}
          </p>
        </div>
        <span className="rounded-full bg-night px-2.5 py-1 text-xs font-bold tabular-nums text-auto">
          {current.departAt}
        </span>
      </div>

      {/* Interactive Sun / Moon / Rain segmented toggle */}
      <div
        role="group"
        aria-label="Switch time and weather scenario"
        className="relative z-10 mt-3 grid grid-cols-3 gap-1 rounded-full border border-line bg-card p-1"
      >
        {TABS.map((tab) => {
          const on = active === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={on}
              onClick={() => selectScenario(tab.id)}
              className={`press inline-flex items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-bold transition-colors ${
                on ? "bg-ink text-paper shadow-sm" : "text-ink-soft hover:text-ink"
              }`}
            >
              <TabIcon id={tab.id} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <ul className="relative z-10 mt-3 space-y-2">
        {current.options.map((opt) => (
          <ViewTransition key={opt.id} name={`hero-opt-${opt.id}`} share="rerank" default="none">
            <li
              className={`rounded-2xl border p-3 transition-shadow ${
                opt.winner
                  ? "border-2 border-ink bg-card shadow-[var(--lift-press)]"
                  : "border-[var(--line-soft)] bg-card/85"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <ModeIcon mode={opt.primaryMode} size={16} className="text-metro" />
                  <span className="truncate font-display text-sm font-extrabold text-ink">
                    {opt.label}
                  </span>
                  {opt.winner ? (
                    <span className="shrink-0 rounded-full bg-auto px-2 py-0.5 text-[10px] font-bold text-on-auto">
                      {bestLabel}
                    </span>
                  ) : opt.hasRainPenalty ? (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-signal-soft px-2 py-0.5 text-[10px] font-bold text-signal">
                      <RainIcon size={11} />
                      Rain
                    </span>
                  ) : opt.hasNightPenalty ? (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-signal-soft px-2 py-0.5 text-[10px] font-bold text-signal">
                      <MoonIcon size={11} />
                      Night
                    </span>
                  ) : null}
                </div>
                <span className="shrink-0 font-display text-base font-extrabold text-ink">
                  <FareMeter text={formatInrRange(opt.costMinInr, opt.costMaxInr)} />
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[11px] text-ink-soft">
                <span>
                  {t.option.time}: <strong className="text-ink">{formatMinutes(opt.minutes)}</strong>
                </span>
                <span>
                  CO2: <strong className="text-ink">{formatCo2(opt.co2g)}</strong>
                </span>
              </div>
            </li>
          </ViewTransition>
        ))}
      </ul>

      <p className="relative z-10 mt-2.5 text-xs leading-relaxed text-ink-soft">
        {current.reason}
      </p>

      {/* Full-width link row prevents awkward 2-line wrap on 390px mobile */}
      <Link
        href={{
          pathname: "/move",
          query: {
            city: "bengaluru",
            from: "mg_road",
            to: "indiranagar",
            at: current.departAt,
            safety: active === "day" ? "standard" : "high",
          },
        }}
        className="relative z-10 mt-3 flex w-full items-center justify-between rounded-xl bg-leaf-soft px-3.5 py-2 text-xs font-bold text-leaf transition-colors hover:bg-leaf hover:text-white"
      >
        <span>Compare all modes for this leg</span>
        <span className="shrink-0">{tryMoveLabel}</span>
      </Link>
    </aside>
  );
}
