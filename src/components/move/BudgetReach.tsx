"use client";

import { useEffect, useState } from "react";
import type { Reach, ReachPlace, ReachRequest } from "@/features/transport/reach";
import type { SafetyPref } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { postJson } from "../api";
import { formatInr, formatInrRange, formatMinutes, MODE_META } from "../format";
import { fieldLabel, inputCls, Segmented } from "../LegPicker";
import { Badge, Card } from "../ui";
import { FARE_COPY } from "./fareCopy";
import { reachCopy } from "./reachCopy";
import type { MoveSnapshot } from "./resolve";

const FIRST = 9;
const MINUTE_STOPS = [0, 15, 30, 45, 60, 90] as const;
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
  const [timeIdx, setTimeIdx] = useState(0);
  const maxMinutes = MINUTE_STOPS[timeIdx];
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
    <Card className="rounded-[20px] p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-2xl font-extrabold sm:text-3xl">{c.title(formatInr(budget))}</h2>
          <p className="mt-1 text-sm text-ink-soft">{c.lede(fromName, at)}</p>
        </div>
        <Badge tone="metro">{copy.group} · {partySize}</Badge>
      </div>

      {/* Compact sliders with live rupee & minute readouts */}
      <div className="mt-4 grid gap-4 rounded-xl border border-line/70 bg-paper p-3.5 sm:grid-cols-2">
        <label className="block">
          <span className="flex items-baseline justify-between gap-2 text-sm">
            <span className="font-medium text-ink-soft">{c.budget}</span>
            <output className="font-display text-lg font-extrabold tabular-nums text-ink">{formatInr(budget)}</output>
          </span>
          <input
            type="range"
            className="budget-range mt-2 w-full"
            min={0}
            max={500}
            step={10}
            value={budget}
            aria-valuetext={formatInr(budget)}
            onChange={(e) => setBudget(Number(e.target.value))}
          />
          <span aria-hidden className="mt-0.5 flex justify-between text-xs tabular-nums text-ink-soft">
            <span>{formatInr(0)}</span>
            <span>{formatInr(500)}</span>
          </span>
        </label>

        <label className="block">
          <span className="flex items-baseline justify-between gap-2 text-sm">
            <span className="font-medium text-ink-soft">{copy.time}</span>
            <output className="font-display text-lg font-extrabold tabular-nums text-ink">
              {maxMinutes === 0 ? copy.unlimited : formatMinutes(maxMinutes)}
            </output>
          </span>
          <input
            type="range"
            className="budget-range mt-2 w-full"
            min={0}
            max={MINUTE_STOPS.length - 1}
            step={1}
            value={timeIdx}
            aria-valuetext={maxMinutes === 0 ? copy.unlimited : formatMinutes(maxMinutes)}
            onChange={(e) => setTimeIdx(Number(e.target.value))}
          />
          <span aria-hidden className="mt-0.5 flex justify-between text-xs tabular-nums text-ink-soft">
            <span>{copy.unlimited}</span>
            <span>{formatMinutes(MINUTE_STOPS[MINUTE_STOPS.length - 1])}</span>
          </span>
        </label>
      </div>

      {/* Clear one-way / return toggle & walking preferences */}
      <div className="mt-3 grid items-end gap-3 sm:grid-cols-[auto_1fr_auto]">
        <Segmented
          label={copy.journey}
          value={returnTrip ? "return" : "oneway"}
          options={[
            { value: "oneway", label: board.once },
            { value: "return", label: board.back },
          ]}
          onChange={(v) => setReturnTrip(v === "return")}
        />
        <label className="block">
          <span className={fieldLabel}>{copy.walking}</span>
          <select
            className={inputCls}
            value={walking}
            onChange={(e) => {
              const value = e.target.value;
              setWalking(value === "limited" || value === "no-walk-only" ? value : "any");
            }}
          >
            <option value="any">{copy.any}</option>
            <option value="limited">{copy.limited}</option>
            <option value="no-walk-only">{copy.noWalkOnly}</option>
          </select>
        </label>
        {returnTrip ? (
          <label className="block">
            <span className={fieldLabel}>{copy.returnAt}</span>
            <input className={inputCls} type="time" aria-invalid={invalidReturn} value={returnAt} onChange={(e) => setReturnChoice(e.target.value)} />
          </label>
        ) : null}
      </div>
      <p className="mt-2 text-xs text-ink-soft">{copy.timeNote}</p>

      {invalidReturn ? (
        <p role="status" className="mt-3 rounded-xl bg-signal-soft px-3 py-2 text-sm text-signal">{copy.nextDay}</p>
      ) : (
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
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-3">
        <p role="status" className="flex items-center gap-2 text-sm font-bold text-ink">
          {reach === null ? (
            copy.loading
          ) : reach === "failed" ? (
            <span className="text-signal">{c.failed}</span>
          ) : (
            <Badge tone={places.length > 0 ? "leaf" : "neutral"}>{c.count(places.length, reach.total)}</Badge>
          )}
        </p>

        {places.length > 0 ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-ink-soft">{copy.compareHint} ({selected.length}/3)</span>
            <label className="flex items-center gap-2 text-xs font-semibold text-ink-soft">
              <span>{copy.sort}</span>
              <select
                className="rounded-xl border border-line bg-card px-2.5 py-1.5 text-xs font-semibold text-ink focus:border-metro"
                value={sort}
                onChange={(e) => onSort(e.target.value)}
              >
                {(["fastest", "cheapest", "mostLeft"] as const).map((s) => (
                  <option key={s} value={s}>{copy[s]}</option>
                ))}
              </select>
            </label>
          </div>
        ) : null}
      </div>

      {reach && reach !== "failed" && !places.length ? (
        <ul className="mt-2 list-inside list-disc rounded-xl bg-paper px-3.5 py-2.5 text-sm text-ink-soft">
          {(reach.noMatchReasons.length ? reach.noMatchReasons : ["unavailable"] as const).map((reason) => (
            <li key={reason}>{copy[reason === "walking" ? "walkingReason" : reason]}</li>
          ))}
        </ul>
      ) : null}

      <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => {
          const checked = selected.includes(p.landmarkId);
          return (
            <li key={p.landmarkId} className="flex flex-col justify-between rounded-xl border border-line bg-paper transition-colors hover:border-metro/60">
              <button
                type="button"
                onClick={() => onPick(p, reach && reach !== "failed" ? reach.maxInr : 0)}
                className="press flex w-full items-start gap-3 p-3.5 text-left hover:text-metro"
              >
                <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line bg-card text-xl">
                  {MODE_META[p.vehicle].emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold leading-snug text-ink">{nameOf(p.landmarkId)}</span>
                  <ReachMetrics place={p} budget={reach && reach !== "failed" ? reach.maxInr : 0} />
                </span>
              </button>
              <label className="flex cursor-pointer items-center gap-2 border-t border-line/60 px-3.5 py-2 text-xs font-medium text-ink-soft">
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!checked && selected.length === 3}
                  onChange={() => {
                    setSelected((ids) => (ids.includes(p.landmarkId) ? ids.filter((id) => id !== p.landmarkId) : ids.length < 3 ? [...ids, p.landmarkId] : ids));
                  }}
                />
                <span>{copy.compare} <span className="sr-only">{nameOf(p.landmarkId)}</span></span>
              </label>
            </li>
          );
        })}
      </ul>

      {!all && places.length > FIRST ? (
        <button type="button" onClick={() => setAll(true)} className="mt-3 text-sm font-bold text-metro underline underline-offset-4">
          {c.more(places.length - FIRST)}
        </button>
      ) : null}

      {picks.length > 0 && reach && reach !== "failed" ? (
        <section className="mt-4 rounded-[16px] border border-metro/35 bg-metro-soft/35 p-3.5">
          <h3 className="text-sm font-extrabold text-ink">{copy.compare}</h3>
          <ul className="mt-2 grid gap-2.5 sm:grid-cols-3">
            {picks.map((p) => (
              <li key={p.landmarkId} className="rounded-xl border border-line bg-card p-3">
                <p className="font-bold text-ink">{nameOf(p.landmarkId)}</p>
                <ReachMetrics place={p} budget={reach.maxInr} />
              </li>
            ))}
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
  const fare = (leg: Pick<ReachPlace, "costMinInr" | "costMaxInr" | "costEstimated">) =>
    leg.costMaxInr === 0 ? FARE_COPY[locale].board.free : `${leg.costEstimated ? "~" : ""}${formatInrRange(leg.costMinInr, leg.costMaxInr)}`;
  return (
    <span className="mt-1 block space-y-0.5 text-xs tabular-nums text-ink-soft">
      <span className="block">{place.inbound ? `${copy.outbound} ${place.outbound.departAt} · ` : ""}{modes(place.outbound)}{place.inbound ? ` · ${fare(place.outbound)} · ${formatMinutes(place.outbound.minutes)}` : ""}</span>
      {place.inbound ? <span className="block">{copy.inbound} {place.inbound.departAt} · {modes(place.inbound)} · {fare(place.inbound)} · {formatMinutes(place.inbound.minutes)}</span> : null}
      <span className="block text-sm font-bold text-ink">{fare(place)} · {formatMinutes(place.minutes)}</span>
      <span className="block font-medium text-leaf">{copy.left}: {formatInr(budget - place.costMaxInr)}</span>
      {place.walkMeters ? <span className="block">{copy.walking}: {new Intl.NumberFormat(locale, { style: "unit", unit: "meter" }).format(place.walkMeters)}</span> : null}
      {place.nightRules ? <span className="block font-semibold text-metro">{copy.night}</span> : null}
    </span>
  );
}
