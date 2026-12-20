"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Constraints, Itinerary } from "@/lib/schemas";
import type { RescueResult, RescueSettings } from "@/features/planner/rescueContract";
import { useI18n } from "@/i18n/client";
import { isAbort, postJson } from "../api";
import { formatInr, formatMinutes } from "../format";
import { Badge, Button, Card, Spinner } from "../ui";
import { rescueMessages } from "./rescueMessages";

export interface RescueReplay {
  change: RescueSettings;
  landmarkIds: string[];
  startingBudget: number | null;
}

export function requestRescue(itinerary: Itinerary, constraints: Constraints, change: RescueSettings, keep: string[], signal?: AbortSignal) {
  return postJson<RescueResult>("/api/plan/rescue", { itinerary, constraints, change, keep }, { signal, timeoutMs: 32_000 });
}

export function TripRescue({ itinerary, constraints, disabled, onApply }: {
  itinerary: Itinerary;
  constraints: Constraints;
  disabled: boolean;
  onApply: (result: Extract<RescueResult, { status: "ready" }>, details: Omit<RescueReplay, "startingBudget">) => void;
}) {
  const { locale } = useI18n();
  const m = rescueMessages(locale);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<RescueSettings["kind"]>("delay");
  const [minutes, setMinutes] = useState(120);
  const [time, setTime] = useState(constraints.departAt ?? "14:00");
  const [keep, setKeep] = useState<string[]>([]);
  const [result, setResult] = useState<RescueResult | "error" | null>(null);
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  const change: RescueSettings = kind === "delay" ? { kind, minutes } : { kind, time };
  const activities = itinerary.items.filter((i) => i.kind === "visit" || i.kind === "food");
  const readyResult = result && result !== "error" && result.status === "ready" ? result : null;
  const difference = readyResult && readyResult.itinerary.budgetInr !== null
    ? readyResult.itinerary.budgetInr - readyResult.itinerary.totals.totalInr
    : null;
  const costDelta = readyResult ? readyResult.itinerary.totals.totalInr - itinerary.totals.totalInr : 0;
  const oldMinutes = itinerary.legs.reduce((n, l) => n + l.minutes, 0);
  const newMinutes = readyResult ? readyResult.itinerary.legs.reduce((n, l) => n + l.minutes, 0) : oldMinutes;
  const minDelta = newMinutes - oldMinutes;
  const field = "min-h-10 w-full rounded-xl border border-line bg-card px-3 text-sm font-medium text-ink focus:border-metro";

  const reset = () => {
    abort.current?.abort();
    setBusy(false);
    setResult(null);
  };

  async function preview(e: FormEvent) {
    e.preventDefault();
    reset();
    const controller = new AbortController();
    abort.current = controller;
    setBusy(true);
    try {
      const response = await requestRescue(itinerary, constraints, change, keep, controller.signal);
      if (!controller.signal.aborted) setResult(response);
    } catch (e) {
      if (!isAbort(e) && !controller.signal.aborted) setResult("error");
    } finally {
      if (abort.current === controller && !controller.signal.aborted) setBusy(false);
    }
  }

  if (!open) {
    return (
      <Card className="rounded-[20px] border-metro/35 bg-metro-soft/45 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-metro">{m.change}</p>
            <h2 className="mt-0.5 text-base font-extrabold text-ink">{m.open}</h2>
          </div>
          <span aria-hidden className="text-lg">⏱️</span>
        </div>
        <Button className="mt-3 w-full" variant="secondary" disabled={disabled} onClick={() => setOpen(true)}>
          {m.open}
        </Button>
      </Card>
    );
  }

  return (
    <Card className="space-y-3 rounded-[20px] border-2 border-metro/45 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-extrabold text-ink">{m.open}</h2>
        <button
          type="button"
          onClick={() => { reset(); setOpen(false); }}
          aria-label={m.cancel}
          className="grid h-7 w-7 place-items-center rounded-full text-ink-soft hover:bg-paper hover:text-ink"
        >
          ×
        </button>
      </div>

      <form className="space-y-3" onSubmit={(e) => void preview(e)}>
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-ink-soft">{m.change}</span>
          <select
            className={field}
            value={kind}
            onChange={(e) => {
              reset();
              setKind(e.target.value as RescueSettings["kind"]);
              setTime(e.target.value === "finish" ? "16:00" : constraints.departAt ?? "14:00");
            }}
          >
            <option value="delay">{m.delay}</option>
            <option value="arrival">{m.arrival}</option>
            <option value="finish">{m.finish}</option>
          </select>
        </label>

        <label className="block space-y-1 text-sm">
          <span className="font-medium text-ink-soft">{kind === "delay" ? m.minutes : m.clock}</span>
          {kind === "delay" ? (
            <select className={field} value={minutes} onChange={(e) => { reset(); setMinutes(Number(e.target.value)); }}>
              {[30, 60, 120, 180].map((n) => (
                <option key={n} value={n}>{formatMinutes(n)}</option>
              ))}
            </select>
          ) : (
            <input className={field} type="time" required value={time} onChange={(e) => { reset(); setTime(e.target.value); }} />
          )}
        </label>

        {activities.length ? (
          <details className="rounded-xl border border-line bg-paper px-3 py-2 text-sm">
            <summary className="cursor-pointer font-semibold text-ink">
              {m.keep} ({keep.length})
            </summary>
            <ul className="mt-2 max-h-44 space-y-1 overflow-y-auto">
              {activities.map((i) => (
                <li key={i.id}>
                  <label className="flex min-h-8 cursor-pointer items-center gap-2 rounded-lg px-1.5 hover:bg-card">
                    <input
                      type="checkbox"
                      checked={keep.includes(i.id)}
                      onChange={(e) => {
                        reset();
                        setKeep((old) => (e.target.checked ? [...old, i.id] : old.filter((id) => id !== i.id)));
                      }}
                    />
                    <span className="truncate">{i.title}</span>
                    <span className="ml-auto shrink-0 text-xs text-ink-soft">{m.day} {i.day}</span>
                  </label>
                </li>
              ))}
            </ul>
          </details>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="sm" disabled={busy || disabled}>
            {busy ? <Spinner /> : null}
            {busy ? m.loading : m.preview}
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={() => { reset(); setOpen(false); }}>
            {m.cancel}
          </Button>
        </div>
      </form>

      <div aria-live="polite" className="space-y-3 text-sm">
        {result === "error" ? (
          <p className="rounded-xl bg-signal-soft px-3 py-2 text-signal">{m.failure}</p>
        ) : null}

        {result && result !== "error" && result.status === "conflict" ? (
          <p className="rounded-xl bg-signal-soft px-3 py-2 text-signal">
            {m[result.reason === "protected" ? "conflict" : result.reason]} {result.titles.join(", ")}
          </p>
        ) : null}

        {readyResult ? (
          <div className="space-y-3 rounded-xl border border-line bg-paper p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="metro">
                {kind === "delay" ? `${m.delay} · +${formatMinutes(minutes)}` : `${kind === "arrival" ? m.arrival : m.finish} · ${time} IST`}
              </Badge>
              {readyResult.arrival ? (
                <Badge tone="neutral">{m.newStart}: {readyResult.arrival} IST</Badge>
              ) : null}
            </div>

            <dl className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-card px-2.5 py-2 border border-line/70">
                <dt className="text-ink-soft">{m.total}</dt>
                <dd className="mt-0.5 font-bold tabular-nums text-ink">
                  {formatInr(itinerary.totals.totalInr)} → {formatInr(readyResult.itinerary.totals.totalInr)}
                </dd>
                <dd className={`text-[11px] font-bold tabular-nums ${costDelta < 0 ? "text-leaf" : costDelta > 0 ? "text-signal" : "text-ink-soft"}`}>
                  {costDelta === 0 ? "±₹0" : costDelta < 0 ? `−${formatInr(-costDelta)}` : `+${formatInr(costDelta)}`}
                </dd>
              </div>

              <div className="rounded-xl bg-card px-2.5 py-2 border border-line/70">
                <dt className="text-ink-soft">{m.travel}</dt>
                <dd className="mt-0.5 font-bold tabular-nums text-ink">
                  {formatMinutes(oldMinutes)} → {formatMinutes(newMinutes)}
                </dd>
                <dd className={`text-[11px] font-bold tabular-nums ${minDelta < 0 ? "text-leaf" : minDelta > 0 ? "text-signal" : "text-ink-soft"}`}>
                  {minDelta === 0 ? "±0 min" : minDelta < 0 ? `−${formatMinutes(-minDelta)}` : `+${formatMinutes(minDelta)}`}
                </dd>
              </div>

              <div className="rounded-xl bg-card px-2.5 py-2 border border-line/70">
                <dt className="text-ink-soft">{m.retained}</dt>
                <dd className="mt-0.5 font-bold tabular-nums text-ink">
                  {readyResult.retained} / {activities.length}
                </dd>
              </div>

              <div className="rounded-xl bg-card px-2.5 py-2 border border-line/70">
                <dt className="text-ink-soft">{difference !== null ? (difference < 0 ? m.over : m.remaining) : m.protectedCount}</dt>
                <dd className={`mt-0.5 font-bold tabular-nums ${difference !== null ? (difference < 0 ? "text-signal" : "text-leaf") : "text-ink"}`}>
                  {difference !== null ? formatInr(Math.abs(difference)) : readyResult.protectedCount}
                </dd>
              </div>
            </dl>

            {readyResult.changes.length ? (
              <ul className="space-y-1.5 text-xs">
                {readyResult.changes.map((edit) => (
                  <li key={edit.id} className="rounded-xl bg-card px-2.5 py-2 border border-line/70">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-ink">{edit.title}</span>
                      <Badge tone={edit.toDay === null ? "signal" : "metro"}>
                        {edit.toDay === null ? m.removed : m.moved}
                        {edit.toDay !== null && edit.toDay !== edit.fromDay ? ` (${m.day} ${edit.fromDay} → ${edit.toDay})` : ""}
                      </Badge>
                    </div>
                    <p className="mt-1 text-ink-soft">
                      {edit.reason === "route" ? m.routeReason : edit.reason === "protected" ? m.priorityReason : m.constraintReason}
                    </p>
                  </li>
                ))}
              </ul>
            ) : null}

            <p className="text-xs text-ink-soft">{m.hours}</p>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                className="flex-1"
                disabled={disabled}
                onClick={() =>
                  onApply(readyResult, {
                    change,
                    landmarkIds: [...new Set(activities.flatMap((i) => (keep.includes(i.id) && i.placeLandmarkId ? [i.placeLandmarkId] : [])))],
                  })
                }
              >
                {m.apply}
              </Button>
              <Button type="button" size="sm" variant="secondary" onClick={reset}>
                {m.cancel}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
