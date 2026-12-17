"use client";

import { useState, type FormEvent } from "react";
import type { FareCheck as Result } from "@/features/transport/vehicles";
import type { TransportRequestInput, TransportResponse } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { postJson } from "../api";
import { formatInr, formatInrRange } from "../format";
import { fieldLabel, inputCls, Segmented } from "../LegPicker";
import { Button, Card, Spinner } from "../ui";
import { FARE_COPY } from "./fareCopy";

const TONE: Record<Result["verdict"], string> = {
  below: "border-metro/30 bg-metro-soft",
  fair: "border-leaf/30 bg-leaf-soft",
  above: "border-auto-deep/40 bg-auto/20",
  far_above: "border-signal/30 bg-signal-soft",
};

/** Compare what a driver asked for with our estimate. Remount (key) it for a new trip. */
export function FareCheck({ request, options }: { request: TransportRequestInput; options: TransportResponse["options"] }) {
  const { t, locale } = useI18n();
  const c = FARE_COPY[locale].check;
  const offered = (["auto", "cab"] as const).filter((v) => options.some((o) => o.id === v));
  const [vehicle, setVehicle] = useState(offered[0]);
  const [quoted, setQuoted] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | "failed" | null>(null);
  if (!vehicle) return null;

  async function check(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      setResult(await postJson<Result>("/api/transport/fare-check", { ...request, vehicle, quotedInr: Number(quoted) }));
    } catch {
      setResult("failed");
    } finally {
      setBusy(false);
    }
  }

  const verdict = (r: Result) => {
    const over = formatInr(Math.round(r.overInr / 10) * 10 || r.overInr);
    // Only autos have a meter to ask for.
    return { below: c.below, fair: c.fair, above: c.above(over), far_above: r.vehicle === "auto" ? c.farAbove(over) : c.above(over) }[r.verdict];
  };
  const range = (r: Result) => formatInrRange(r.expectedMinInr, r.expectedMaxInr);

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
              setResult(null);
            }}
          />
        ) : null}
        <label className="block">
          <span className={fieldLabel}>{c.quoted}</span>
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
              setResult(null);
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
        {result && result !== "failed" ? (
          <div className={`diff-in mt-3 rounded-2xl border p-3 ${TONE[result.verdict]}`}>
            <p className="font-bold">{verdict(result)}</p>
            <p className="mt-1 text-sm">{c.expected(`~${range(result)}`)}</p>
            {result.vehicle === "auto" && result.overInr > 0 ? <p className="mt-2 text-sm italic">{c.say(range(result))}</p> : null}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
