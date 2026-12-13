"use client";

import { useEffect, useRef } from "react";
import type { Itinerary, RebudgetResponse } from "@/lib/schemas";
import { Badge, Card } from "../ui";
import { formatCo2, formatInr, formatMinutes } from "../format";
import { budgetSliderRange, budgetStatus, budgetUsedPct, groupLabel, type BudgetStatus } from "./budget";

export function TotalsCard({ itinerary, budget, partySize }: { itinerary: Itinerary; budget: number | null; partySize: number }) {
  const { totals } = itinerary;
  const status = budgetStatus(totals.totalInr, budget);
  const warnings = status.kind === "none"
    ? itinerary.warnings.filter((warning) => !warning.includes("lower the budget slider"))
    : itinerary.warnings;
  const pct = budgetUsedPct(totals.totalInr, budget);
  const over = status.kind === "over";
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg font-bold">Trip total</h2>
        <StatusBadge status={status} />
      </div>
      <p className="font-display mt-1 text-4xl font-extrabold">
        {formatInr(totals.totalInr)}
        {budget !== null ? <span className="text-lg font-semibold text-ink-soft"> / {formatInr(budget)}</span> : null}
      </p>
      {pct !== null ? (
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper" aria-hidden>
          <div className={`h-full rounded-full ${over ? "bg-signal" : "bg-leaf"}`} style={{ width: `${pct}%` }} />
        </div>
      ) : null}
      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-xl bg-paper px-3 py-2">
          <dt className="text-ink-soft">Activities & food</dt>
          <dd className="font-semibold">{formatInr(totals.activitiesInr)}</dd>
        </div>
        <div className="rounded-xl bg-paper px-3 py-2">
          <dt className="text-ink-soft">Getting around</dt>
          <dd className="font-semibold">{formatInr(totals.transportInr)}</dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-ink-soft">
        {partySize > 1
          ? `Total for ${groupLabel(partySize)}: entry and food for each person, plus each ride's full fare.`
          : `Total for ${groupLabel(partySize)}.`}{" "}
        Includes estimates (marked ~₹ est.); totals are computed in code.
      </p>
      {warnings.length > 0 ? (
        <ul className="mt-3 space-y-1.5">
          {warnings.map((w) => (
            <li key={w} className="flex gap-2 rounded-xl bg-auto/20 px-3 py-2 text-sm">
              <span aria-hidden>⚠️</span>
              {w}
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}

function StatusBadge({ status }: { status: BudgetStatus }) {
  switch (status.kind) {
    case "none":
      return <Badge>No budget set</Badge>;
    case "exact":
      return <Badge tone="leaf">Exactly on budget</Badge>;
    case "under":
      return <Badge tone="leaf">{formatInr(status.leftInr)} under budget</Badge>;
    case "over":
      return <Badge tone="signal">{formatInr(status.overInr)} over budget</Badge>;
  }
}

export function Co2Badge({ co2g, co2AllCabG }: { co2g: number; co2AllCabG: number }) {
  const saved = co2AllCabG - co2g;
  if (co2AllCabG <= 0) return null;
  const pct = Math.round((saved / co2AllCabG) * 100);
  return (
    <div className="flex items-center gap-3 rounded-[20px] border border-leaf/30 bg-leaf-soft px-4 py-3">
      <span aria-hidden className="text-2xl">🌿</span>
      <p className="text-sm leading-snug">
        {saved > 0 ? (
          <>
            <span className="font-display text-lg font-extrabold text-leaf">{formatCo2(saved)} less CO2</span> than going everywhere by cab ({pct}%).
          </>
        ) : (
          <>This plan emits about the same CO2 as going everywhere by cab.</>
        )}
        <span className="block text-xs text-ink-soft">
          {formatCo2(co2g)} vs {formatCo2(co2AllCabG)} all-cab · estimated
        </span>
      </p>
    </div>
  );
}

export function BudgetSlider({
  base,
  value,
  onInput,
  onCommit,
  busy,
}: {
  base: number;
  value: number;
  onInput: (v: number) => void;
  onCommit: (v: number) => void;
  busy: boolean;
}) {
  const { min, max, step } = budgetSliderRange(base);
  const keyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => clearTimeout(keyTimer.current ?? undefined), []);
  const commit = (e: { currentTarget: HTMLInputElement }) => {
    clearTimeout(keyTimer.current ?? undefined);
    onCommit(Number(e.currentTarget.value));
  };
  return (
    <Card className="p-4">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor="budget-range" className="text-lg font-bold">
          What if my budget was…
        </label>
        <output htmlFor="budget-range" className="font-display text-2xl font-extrabold">
          {formatInr(value)}
        </output>
      </div>
      <input
        id="budget-range"
        type="range"
        className="budget-range mt-3 w-full focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-metro"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-busy={busy}
        aria-valuetext={formatInr(value)}
        onChange={(e) => onInput(Number(e.target.value))}
        onPointerUp={commit}
        onKeyUp={(e) => {
          if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(e.key)) return;
          // Keyboard: wait until the user stops pressing before re-planning
          const v = Number(e.currentTarget.value);
          clearTimeout(keyTimer.current ?? undefined);
          keyTimer.current = setTimeout(() => onCommit(v), 450);
        }}
      />
      <div className="mt-1 flex justify-between text-xs text-ink-soft">
        <span>{formatInr(min)}</span>
        <span>{busy ? "Re-planning rides…" : "Release to re-plan rides"}</span>
        <span>{formatInr(max)}</span>
      </div>
    </Card>
  );
}

export function DiffBanner({ result, budget, onDismiss }: { result: RebudgetResponse; budget: number; onDismiss: () => void }) {
  const { diff, savedInr, feasible, itinerary } = result;
  const total = itinerary.totals.totalInr;
  const status = budgetStatus(total, budget);
  const over = status.kind === "over";
  const rides = (n: number) => `${n} ${n === 1 ? "ride" : "rides"}`;

  let headline: string;
  if (diff.length === 0) headline = over ? `Couldn't bring this plan down to ${formatInr(budget)}.` : `No ride changes needed for ${formatInr(budget)}.`;
  else if (savedInr > 0) headline = `Saved ${formatInr(savedInr)} on your original plan by switching ${rides(diff.length)}.`;
  else if (savedInr < 0) headline = `Upgraded ${rides(diff.length)} for ${formatInr(-savedInr)} more than your original plan.`;
  else headline = `Switched ${rides(diff.length)}.`;

  const fit =
    status.kind === "over"
      ? `New total ${formatInr(total)}, ${formatInr(status.overInr)} over your ${formatInr(budget)} budget.`
      : status.kind === "exact"
        ? `New total ${formatInr(total)}, exactly your ${formatInr(budget)} budget.`
        : status.kind === "under"
          ? `New total ${formatInr(total)}, ${formatInr(status.leftInr)} under your ${formatInr(budget)} budget.`
          : `New total ${formatInr(total)}.`;

  return (
    <div role="status" className={`diff-in rounded-[20px] border-2 p-4 ${over ? "border-signal bg-signal-soft" : "border-leaf bg-leaf-soft"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-lg font-extrabold leading-tight">{headline}</p>
          <p className="mt-1 text-sm">{fit}</p>
          {over && !feasible ? <p className="mt-1 text-sm">These are already the cheapest sensible rides. To go lower, drop a paid activity or a day.</p> : null}
        </div>
        <button type="button" onClick={onDismiss} className="rounded-full px-2 text-lg text-ink-soft hover:text-ink" aria-label="Hide changes summary">
          ×
        </button>
      </div>
      {diff.length > 0 ? (
        <ul className="mt-2 space-y-1 text-sm">
          {diff.map((d) => (
            <li key={d.legId} className="flex flex-wrap gap-x-2">
              <span className="font-semibold">Day {d.day}:</span>
              <span>
                {d.fromLabel} → {d.toLabel}
              </span>
              <span className={d.deltaInr <= 0 ? "font-semibold text-leaf" : "font-semibold text-signal"}>
                {d.deltaInr <= 0 ? `saved ${formatInr(-d.deltaInr)}` : `+${formatInr(d.deltaInr)}`}
              </span>
              {d.deltaMinutes !== 0 ? (
                <span className="text-ink-soft">
                  ({d.deltaMinutes > 0 ? "+" : "−"}
                  {formatMinutes(Math.abs(d.deltaMinutes))})
                </span>
              ) : null}
              {d.reason ? <span className="w-full text-ink-soft">{d.reason}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
