"use client";

import { useEffect, useState } from "react";
import type { Reach } from "@/features/transport/reach";
import type { SafetyPref } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { postJson } from "../api";
import { formatInr, formatInrRange, formatMinutes, MODE_META } from "../format";
import { fieldLabel } from "../LegPicker";
import { Card } from "../ui";
import { FARE_COPY } from "./fareCopy";
import type { MoveSnapshot } from "./resolve";

const START_INR = 50;
const FIRST = 9;

/** Every place within a fare budget of the trip's starting point. A tap compares rides to it. */
export function BudgetReach({ snap, fromName, nameOf, onPick }: {
  snap: Pick<MoveSnapshot, "city" | "from" | "at" | "partySize"> & { safety: SafetyPref };
  fromName: string;
  nameOf: (id: string) => string;
  onPick: (landmarkId: string) => void;
}) {
  const { t, locale } = useI18n();
  const c = FARE_COPY[locale].reach;
  const { city, from, at, partySize, safety } = snap;
  const [budget, setBudget] = useState(START_INR);
  const [all, setAll] = useState(false);
  const [reach, setReach] = useState<Reach | "failed" | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    // Wait for the slider to settle before asking.
    const timer = setTimeout(() => {
      postJson<Reach>("/api/transport/reach", { city, fromLandmarkId: from, departAt: at, partySize, safety, maxInr: budget }, { signal: ctrl.signal })
        .then(setReach)
        .catch(() => {
          if (!ctrl.signal.aborted) setReach("failed");
        });
    }, 350);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [city, from, at, partySize, safety, budget]);

  const places = reach && reach !== "failed" ? reach.places : [];
  const shown = all ? places : places.slice(0, FIRST);
  return (
    <Card className="p-4 sm:p-6">
      <h2 className="text-2xl font-extrabold sm:text-3xl">{c.title(formatInr(budget))}</h2>
      <p className="mt-1 text-sm text-ink-soft">{c.lede(fromName, at)}</p>
      <label className="mt-4 block max-w-xl">
        <span className={fieldLabel}>{c.budget}</span>
        <input type="range" className="budget-range mt-1 w-full" min={10} max={500} step={10} value={budget} aria-valuetext={formatInr(budget)} onChange={(e) => setBudget(Number(e.target.value))} />
        <span aria-hidden className="mt-1 flex justify-between text-xs text-ink-soft"><span>{formatInr(10)}</span><span>{formatInr(500)}</span></span>
      </label>
      <p role="status" className="mt-3 text-sm font-semibold">
        {reach === null ? null : reach === "failed" ? <span className="text-signal">{c.failed}</span> : places.length ? c.count(places.length, reach.total) : c.none}
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => (
          <li key={p.landmarkId}>
            <button type="button" onClick={() => onPick(p.landmarkId)} className="press flex h-full w-full items-center gap-3 rounded-2xl border border-line bg-paper p-3 text-left hover:border-metro">
              <span aria-hidden className="text-2xl">{MODE_META[p.vehicle].emoji}</span>
              <span className="min-w-0">
                <span className="block font-bold leading-tight">{nameOf(p.landmarkId)}</span>
                <span className="block text-sm text-ink-soft">
                  {t.modes[p.vehicle]} · {p.costMaxInr === 0 ? FARE_COPY[locale].board.free : `${p.costEstimated ? "~" : ""}${formatInrRange(p.costMinInr, p.costMaxInr)}`} · {formatMinutes(p.minutes)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {!all && places.length > FIRST ? (
        <button type="button" onClick={() => setAll(true)} className="mt-3 text-sm font-bold text-metro underline underline-offset-4">{c.more(places.length - FIRST)}</button>
      ) : null}
    </Card>
  );
}
