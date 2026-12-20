"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { FareCheck as Result } from "@/features/transport/vehicles";
import type { TransportRequestInput, TransportResponse } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { postJson } from "../api";
import { formatInr, formatInrRange, formatMinutes } from "../format";
import { fieldLabel, inputCls, Segmented } from "../LegPicker";
import { Button, Card, Spinner } from "../ui";
import { FARE_COPY } from "./fareCopy";
import { publisherNames, type SourceNames } from "./labels";
import { PhotoFare } from "./PhotoFare";
import { reachCopy } from "./reachCopy";
import { createRequestGate } from "./resolve";

const TONE: Record<Result["verdict"], string> = {
  below: "border-metro/30 bg-metro-soft",
  fair: "border-leaf/30 bg-leaf-soft",
  above: "border-auto-deep/40 bg-auto/20",
  far_above: "border-signal/30 bg-signal-soft",
};

/** Compare what a driver asked for with our estimate. Remount (key) it for a new trip. */
export function FareCheck({ request, options, sourceNames }: {
  request: TransportRequestInput;
  options: TransportResponse["options"];
  sourceNames: SourceNames;
}) {
  const { t, locale } = useI18n();
  const c = FARE_COPY[locale].check;
  const copy = reachCopy(locale);
  const offered = (["auto", "cab"] as const).filter((v) => options.some((o) => o.id === v));
  const [vehicle, setVehicle] = useState(offered[0]);
  const [quoted, setQuoted] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | "failed" | null>(null);
  const [gate] = useState(createRequestGate);
  useEffect(() => () => gate.invalidate(), [gate]);
  if (!vehicle) return null;

  function reset() {
    gate.invalidate();
    setBusy(false);
    setResult(null);
  }

  async function check(e: FormEvent) {
    e.preventDefault();
    const ticket = gate.begin();
    setBusy(true);
    setResult(null);
    try {
      const checked = await postJson<Result>("/api/transport/fare-check", { ...request, vehicle, quotedInr: Number(quoted) }, { signal: ticket.signal });
      if (ticket.current()) setResult(checked);
    } catch {
      if (ticket.current()) setResult("failed");
    } finally {
      if (ticket.current()) setBusy(false);
    }
  }

  const verdict = (r: Result) => r.overInr > 0 ? `+${formatInr(r.overInr)} · ${copy.above}` : r.verdict === "below" ? c.below : c.fair;
  const range = (r: Result) => formatInrRange(r.expectedMinInr, r.expectedMaxInr);
  const renderVerdict = (r: Result) => (
    <div className={`diff-in mt-3 rounded-2xl border p-3 ${TONE[r.verdict]}`}>
      <p className="font-bold">{verdict(r)}</p>
      <p className="mt-1 text-sm">{copy.quote}: {formatInr(r.quotedInr)}</p>
      <p className="text-sm">{c.expected(`~${range(r)}`)}</p>
      <p className="mt-1 text-sm text-ink-soft">{r.vehicle === "auto" ? copy.meter : copy.cab}</p>
      {r.model ? <FareModelDetails result={r} sourceNames={sourceNames} /> : null}
      {r.vehicle === "auto" && r.overInr > 0 ? <p className="mt-2 text-sm italic">{c.say(range(r))}</p> : null}
    </div>
  );

  return (
    <Card className="p-4">
      <h2 className="text-lg font-bold">{c.title}</h2>
      <p className="mb-3 mt-1 text-sm text-ink-soft">{c.lede}</p>
      <form onSubmit={check} className="space-y-3">
        {offered.length > 1 ? (
          <Segmented
            label={c.vehicle}
            value={vehicle}
            options={offered.map((v) => ({ value: v, label: t.modes[v] }))}
            onChange={(v) => {
              setVehicle(v);
              reset();
            }}
          />
        ) : null}
        <label className="block">
          <span className={fieldLabel}>{c.quoted}{(request.partySize ?? 1) > 1 ? ` · ${copy.group} (${request.partySize})` : ""}</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={20000}
            step={1}
            required
            className={inputCls}
            value={quoted}
            onChange={(e) => {
              setQuoted(e.target.value);
              reset();
            }}
          />
        </label>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? <Spinner /> : null}
          {c.button}
        </Button>
      </form>
      <div role="status">
        {result === "failed" ? <p className="mt-3 text-sm text-signal">{c.failed}</p> : null}
        {result && result !== "failed" ? renderVerdict(result) : null}
      </div>
      <PhotoFare request={request} renderVerdict={renderVerdict} />
    </Card>
  );
}

function FareModelDetails({ result, sourceNames }: { result: Result; sourceNames: SourceNames }) {
  const { t, locale } = useI18n();
  const copy = reachCopy(locale);
  const m = result.model;
  if (!m) return null;
  const rupees = (value: number | [number, number]) => Array.isArray(value) ? formatInrRange(...value) : formatInr(value);
  const distance = (km: number) => new Intl.NumberFormat(locale, { style: "unit", unit: "kilometer", maximumFractionDigits: 1 }).format(km);
  const auto = result.vehicle === "auto";
  const rows = [
    { label: copy.dist, value: distance(m.distanceKm) },
    { label: auto ? copy.autoBase : copy.cabBase, value: m.meterDistanceKm ? `${rupees(m.base)} / ${distance(m.meterDistanceKm)}` : rupees(m.base) },
    { label: auto ? copy.autoDistance : copy.cabDistance, value: rupees(m.perKm) },
    ...(m.perMin ? [{ label: copy.cabTime, value: rupees(m.perMin) }] : []),
    ...(m.rideMinutes !== undefined ? [{ label: copy.driving, value: formatMinutes(m.rideMinutes) }] : []),
    ...(m.factor > 1 ? [{ label: auto ? copy.nightFactor : copy.surge, value: `×${m.factor}` }] : []),
    ...(m.airportSurchargeInr ? [{ label: copy.airport, value: formatInr(m.airportSurchargeInr) }] : []),
  ];
  return (
    <details className="mt-2 text-sm">
      <summary className="cursor-pointer font-semibold">
        {copy.source} · {m.estimated ? t.move.estSuffix.trim() : t.option.tariff} · {m.vehicles} × {t.modes[result.vehicle]}
      </summary>
      <dl className="mt-1">
        {rows.map((row) => <div className="flex justify-between gap-2" key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}
      </dl>
      {m.sources.length > 0 ? <p className="mt-1 text-ink-soft">{publisherNames(m.sources, sourceNames).join(" · ")}</p> : null}
    </details>
  );
}
