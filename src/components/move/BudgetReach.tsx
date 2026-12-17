"use client";

import { useEffect, useState } from "react";
import type { Reach, ReachPlace, ReachRequest } from "@/features/transport/reach";
import type { SafetyPref } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { postJson } from "../api";
import { formatInr, formatInrRange, formatMinutes, MODE_META } from "../format";
import { fieldLabel, inputCls } from "../LegPicker";
import { Card } from "../ui";
import { FARE_COPY } from "./fareCopy";
import { reachCopy } from "./reachCopy";
import type { MoveSnapshot } from "./resolve";

const FIRST = 9;
const MINUTE_OPTIONS = [15, 30, 45, 60, 90];
const DEFAULT_RETURN_GAP_MINUTES = 60;

type Search = Pick<MoveSnapshot, "city" | "from" | "at" | "partySize"> & { safety: SafetyPref };
type Props = { snap: Search; fromName: string; nameOf: (id: string) => string; onPick: (place: ReachPlace, budget: number) => void };

function suggestedReturn(at: string): string {
  const [hours, minutes] = at.split(":").map(Number);
  const next = Math.min(1439, hours * 60 + minutes + DEFAULT_RETURN_GAP_MINUTES);
  return `${String(Math.floor(next / 60)).padStart(2, "0")}:${String(next % 60).padStart(2, "0")}`;
}

export function BudgetReach({ snap, fromName, nameOf, onPick }: Props) {
  const { locale } = useI18n();
  const c = FARE_COPY[locale].reach;
  const copy = reachCopy(locale);
  const board = FARE_COPY[locale].board;
  const { city, from, at, partySize, safety } = snap;
  const [budget, setBudget] = useState(50);
  const [maxMinutes, setMaxMinutes] = useState(0);
  const [walking, setWalking] = useState<NonNullable<ReachRequest["walking"]>>("any");
  const [returnTrip, setReturnTrip] = useState(false);
  const [returnChoice, setReturnChoice] = useState<string | null>(null);
  const [sort, setSort] = useState("fastest");
  const returnAt = returnTrip ? (returnChoice ?? suggestedReturn(at)) : undefined;
  const invalidReturn = returnTrip && (!returnAt || returnAt <= at);
  const search = JSON.stringify({
    city, fromLandmarkId: from, departAt: at, partySize, safety, maxInr: budget,
    maxMinutes: maxMinutes || undefined, walking, returnAt,
  });

  return (
    <Card className="p-4 sm:p-6">
      <h2 className="text-2xl font-extrabold sm:text-3xl">{c.title(formatInr(budget))}</h2>
      <p className="mt-1 text-sm text-ink-soft">{c.lede(fromName, at)}</p>
      <div className="mt-4 grid items-start gap-3 sm:grid-cols-2">
        <label className="block">
          <span className={fieldLabel}>{copy.group} · {partySize}</span>
          <input type="range" className="budget-range mt-1 w-full" min={0} max={500} step={10} value={budget} aria-valuetext={formatInr(budget)} onChange={(e) => setBudget(Number(e.target.value))} />
          <span aria-hidden className="flex justify-between text-xs text-ink-soft"><span>{formatInr(0)}</span><span>{formatInr(500)}</span></span>
        </label>
        <label>
          <span className={fieldLabel}>{copy.time}</span>
          <select className={inputCls} value={maxMinutes} onChange={(e) => setMaxMinutes(Number(e.target.value))}>
            <option value={0}>{copy.unlimited}</option>
            {MINUTE_OPTIONS.map((m) => <option key={m} value={m}>{formatMinutes(m)}</option>)}
          </select>
        </label>
      </div>
      <details className="mt-3 rounded-xl border border-line px-3 py-2">
        <summary className="cursor-pointer font-semibold">{copy.filters}</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label>
            <span className={fieldLabel}>{copy.journey}</span>
            <select className={inputCls} value={returnTrip ? "return" : "oneway"} onChange={(e) => setReturnTrip(e.target.value === "return")}>
              <option value="oneway">{board.once}</option>
              <option value="return">{board.back}</option>
            </select>
          </label>
          {returnTrip ? <label>
            <span className={fieldLabel}>{copy.returnAt}</span>
            <input className={inputCls} type="time" aria-invalid={invalidReturn} value={returnAt} onChange={(e) => setReturnChoice(e.target.value)} />
          </label> : null}
          <label>
            <span className={fieldLabel}>{copy.walking}</span>
            <select className={inputCls} value={walking} onChange={(e) => {
              const value = e.target.value;
              setWalking(value === "limited" || value === "no-walk-only" ? value : "any");
            }}>
              <option value="any">{copy.any}</option>
              <option value="limited">{copy.limited}</option>
              <option value="no-walk-only">{copy.noWalkOnly}</option>
            </select>
          </label>
        </div>
        <p className="mt-2 text-sm text-ink-soft">{copy.timeNote}</p>
      </details>
      {invalidReturn ? <p role="status" className="mt-3 text-sm text-signal">{copy.nextDay}</p> : (
        <ReachResults key={search} search={search} sort={sort} onSort={setSort} nameOf={nameOf} onPick={onPick} />
      )}
    </Card>
  );
}

function ReachResults({ search, sort, onSort, nameOf, onPick }: Pick<Props, "nameOf" | "onPick"> & {
  search: string;
  sort: string;
  onSort: (sort: string) => void;
}) {
  const { locale } = useI18n();
  const c = FARE_COPY[locale].reach;
  const copy = reachCopy(locale);
  const [all, setAll] = useState(false);
  const [reach, setReach] = useState<Reach | "failed" | null>(null);
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      postJson<Reach>("/api/transport/reach", JSON.parse(search), { signal: ctrl.signal })
        .then((result) => { if (!ctrl.signal.aborted) setReach(result); })
        .catch(() => { if (!ctrl.signal.aborted) setReach("failed"); });
    }, 350);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [search]);

  const places = reach && reach !== "failed" ? [...reach.places] : [];
  // With a single budget, least upper fare and most remaining budget produce the same ordering.
  if (sort !== "fastest") places.sort((a, b) => a.costMaxInr - b.costMaxInr || a.minutes - b.minutes);
  const shown = all ? places : places.slice(0, FIRST);
  const picks = selected.flatMap((id) => places.find((place) => place.landmarkId === id) ?? []);

  return (
    <>
      <p role="status" className="mt-3 text-sm font-semibold">
        {reach === null ? copy.loading : reach === "failed" ? <span className="text-signal">{c.failed}</span> : c.count(places.length, reach.total)}
      </p>
      {reach && reach !== "failed" && !places.length ? (
        <ul className="mt-1 list-inside list-disc text-sm text-ink-soft">
          {(reach.noMatchReasons.length ? reach.noMatchReasons : ["unavailable"] as const).map((reason) => <li key={reason}>{copy[reason === "walking" ? "walkingReason" : reason]}</li>)}
        </ul>
      ) : null}
      {places.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label>
            <span className={fieldLabel}>{copy.sort}</span>
            <select className={inputCls} value={sort} onChange={(e) => onSort(e.target.value)}>
              {(["fastest", "cheapest", "mostLeft"] as const).map((s) => <option key={s} value={s}>{copy[s]}</option>)}
            </select>
          </label>
          <p className="text-sm text-ink-soft">{copy.compareHint} ({selected.length}/3)</p>
        </div>
      ) : null}
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => {
          const checked = selected.includes(p.landmarkId);
          return (
            <li key={p.landmarkId} className="rounded-2xl border border-line bg-paper">
              <button type="button" onClick={() => onPick(p, reach && reach !== "failed" ? reach.maxInr : 0)} className="press flex w-full items-start gap-3 p-3 text-left hover:text-metro">
                <span aria-hidden className="text-2xl">{MODE_META[p.vehicle].emoji}</span>
                <span className="min-w-0">
                  <span className="block font-bold leading-tight">{nameOf(p.landmarkId)}</span>
                  <ReachMetrics place={p} budget={reach && reach !== "failed" ? reach.maxInr : 0} />
                </span>
              </button>
              <label className="flex items-center gap-2 px-3 pb-3 text-sm">
                <input type="checkbox" checked={checked} disabled={!checked && selected.length === 3} onChange={() => {
                  setSelected((ids) => ids.includes(p.landmarkId) ? ids.filter((id) => id !== p.landmarkId) : ids.length < 3 ? [...ids, p.landmarkId] : ids);
                }} />
                <span>{copy.compare} <span className="sr-only">{nameOf(p.landmarkId)}</span></span>
              </label>
            </li>
          );
        })}
      </ul>
      {!all && places.length > FIRST ? (
        <button type="button" onClick={() => setAll(true)} className="mt-3 text-sm font-bold text-metro underline underline-offset-4">{c.more(places.length - FIRST)}</button>
      ) : null}
      {picks.length > 0 && reach && reach !== "failed" ? (
        <section className="mt-4 rounded-2xl border border-line px-3 py-2">
          <h3 className="font-semibold">{copy.compare}</h3>
          <ul className="mt-2 grid gap-3 sm:grid-cols-3">
            {picks.map((p) => <li key={p.landmarkId}><p className="font-bold">{nameOf(p.landmarkId)}</p><ReachMetrics place={p} budget={reach.maxInr} /></li>)}
          </ul>
        </section>
      ) : null}
    </>
  );
}

export function ReachMetrics({ place, budget }: { place: ReachPlace; budget: number }) {
  const { t, locale } = useI18n();
  const copy = reachCopy(locale);
  const modes = (leg: ReachPlace["outbound"]) => Array.from(new Set(leg.modes.map((mode) => t.modes[mode]))).join(" + ");
  const fare = (leg: Pick<ReachPlace, "costMinInr" | "costMaxInr" | "costEstimated">) => leg.costMaxInr === 0
    ? FARE_COPY[locale].board.free : `${leg.costEstimated ? "~" : ""}${formatInrRange(leg.costMinInr, leg.costMaxInr)}`;
  return (
    <span className="block text-sm text-ink-soft">
      <span className="block">{place.inbound ? `${copy.outbound} ${place.outbound.departAt} · ` : ""}{modes(place.outbound)}{place.inbound ? ` · ${fare(place.outbound)} · ${formatMinutes(place.outbound.minutes)}` : ""}</span>
      {place.inbound ? <span className="block">{copy.inbound} {place.inbound.departAt} · {modes(place.inbound)} · {fare(place.inbound)} · {formatMinutes(place.inbound.minutes)}</span> : null}
      <span className="block font-semibold">{fare(place)} · {formatMinutes(place.minutes)}</span>
      <span className="block">{copy.left}: {formatInr(budget - place.costMaxInr)}</span>
      {place.walkMeters ? <span className="block">{copy.walking}: {new Intl.NumberFormat(locale, { style: "unit", unit: "meter" }).format(place.walkMeters)}</span> : null}
      {place.nightRules ? <span className="block">{copy.night}</span> : null}
    </span>
  );
}
