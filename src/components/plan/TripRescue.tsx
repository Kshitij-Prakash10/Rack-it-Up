"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Constraints, Itinerary } from "@/lib/schemas";
import type { RescueResult, RescueSettings } from "@/features/planner/rescueContract";
import { useI18n } from "@/i18n/client";
import { isAbort, postJson } from "../api";
import { formatInr } from "../format";
import { Button, Card } from "../ui";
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
  const difference = result && result !== "error" && result.status === "ready" && result.itinerary.budgetInr !== null
    ? result.itinerary.budgetInr - result.itinerary.totals.totalInr : null;
  const field = "min-h-10 w-full rounded-xl border border-line bg-card px-2 text-ink";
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

  if (!open) return <Button className="w-full" variant="secondary" disabled={disabled} onClick={() => setOpen(true)}>{m.open}</Button>;
  return (
    <Card className="space-y-3 p-3">
      <h2 className="font-extrabold">{m.open}</h2>
      <form className="space-y-3" onSubmit={(e) => void preview(e)}>
        <label className="block space-y-1 text-sm">
          <span>{m.change}</span>
          <select className={field} value={kind} onChange={(e) => {
            reset();
            setKind(e.target.value as RescueSettings["kind"]);
            setTime(e.target.value === "finish" ? "16:00" : constraints.departAt ?? "14:00");
          }}>
            <option value="delay">{m.delay}</option>
            <option value="arrival">{m.arrival}</option>
            <option value="finish">{m.finish}</option>
          </select>
        </label>
        <label className="block space-y-1 text-sm">
          <span>{kind === "delay" ? m.minutes : m.clock}</span>
          {kind === "delay" ? (
            <select className={field} value={minutes} onChange={(e) => { reset(); setMinutes(Number(e.target.value)); }}>
              {[30, 60, 120, 180].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          ) : <input className={field} type="time" required value={time} onChange={(e) => { reset(); setTime(e.target.value); }} />}
        </label>
        {activities.length ? <details className="text-sm">
          <summary className="cursor-pointer font-semibold">{m.keep} ({keep.length})</summary>
          <ul className="mt-1 max-h-48 overflow-y-auto">
            {activities.map((i) => <li key={i.id}>
              <label className="flex min-h-9 items-center gap-2 px-1">
                <input type="checkbox" checked={keep.includes(i.id)} onChange={(e) => {
                  reset();
                  setKeep((old) => e.target.checked ? [...old, i.id] : old.filter((id) => id !== i.id));
                }} />
                {i.title} · {m.day} {i.day}
              </label>
            </li>)}
          </ul>
        </details> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy || disabled}>{busy ? m.loading : m.preview}</Button>
          <Button type="button" variant="secondary" onClick={() => { reset(); setOpen(false); }}>{m.cancel}</Button>
        </div>
      </form>
      <div aria-live="polite" className="space-y-2 text-sm">
        {result === "error" ? <p>{m.failure}</p> : null}
        {result && result !== "error" && result.status === "conflict" ? (
          <p>{m[result.reason === "protected" ? "conflict" : result.reason]} {result.titles.join(", ")}</p>
        ) : null}
        {result && result !== "error" && result.status === "ready" ? <>
          <dl className="grid grid-cols-[1fr_auto] gap-1">
            {result.arrival ? <><dt>{m.newStart}</dt><dd>{result.arrival} IST</dd></> : null}
            <dt>{m.total}</dt><dd>{formatInr(itinerary.totals.totalInr)} → {formatInr(result.itinerary.totals.totalInr)}</dd>
            <dt>{m.travel}</dt><dd>{itinerary.legs.reduce((n, l) => n + l.minutes, 0)} → {result.itinerary.legs.reduce((n, l) => n + l.minutes, 0)}</dd>
            <dt>{m.retained}</dt><dd>{result.retained}/{activities.length}</dd>
            <dt>{m.protectedCount}</dt><dd>{result.protectedCount}</dd>
            {difference !== null ? <><dt>{difference < 0 ? m.over : m.remaining}</dt><dd>{formatInr(Math.abs(difference))}</dd></> : null}
          </dl>
          {result.changes.length ? <ul className="space-y-1">
            {result.changes.map((edit) => <li key={edit.id}>
              <span className="font-semibold">{edit.title}</span> · {edit.toDay === null ? m.removed : m.moved}
              {edit.toDay !== null && edit.toDay !== edit.fromDay ? ` (${m.day} ${edit.fromDay} → ${edit.toDay})` : ""}.
              {" "}{edit.reason === "route" ? m.routeReason : edit.reason === "protected" ? m.priorityReason : m.constraintReason}
            </li>)}
          </ul> : null}
          <p className="text-ink-soft">{m.hours}</p>
          <Button type="button" disabled={disabled} onClick={() => onApply(result, {
            change,
            landmarkIds: [...new Set(activities.flatMap((i) => keep.includes(i.id) && i.placeLandmarkId ? [i.placeLandmarkId] : []))],
          })}>{m.apply}</Button>
        </> : null}
      </div>
    </Card>
  );
}
