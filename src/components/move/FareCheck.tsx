"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { FareCheck as Result } from "@/features/transport/vehicles";
import type { TransportRequestInput, TransportResponse } from "@/lib/schemas";
import type { Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { postJson } from "../api";
import { formatInr, formatInrRange, formatMinutes } from "../format";
import { fieldLabel, inputCls, Segmented } from "../LegPicker";
import { Badge, Button, Card, Spinner } from "../ui";
import { FARE_COPY } from "./fareCopy";
import { FareRangeMeter } from "./FareRangeMeter";
import { publisherNames, type SourceNames } from "./labels";
import { PhotoFare } from "./PhotoFare";
import { reachCopy } from "./reachCopy";
import { createRequestGate } from "./resolve";

const TONE: Record<Result["verdict"], string> = {
  below: "border-metro/35 bg-metro-soft/75",
  fair: "border-leaf/35 bg-leaf-soft/80",
  above: "border-auto-deep/45 bg-auto/20",
  far_above: "border-signal/35 bg-signal-soft",
};

const TAB_COPY: Record<Locale, { quoteTab: string; photoTab: string; diff: string; inRange: string }> = {
  en: { quoteTab: "Enter a quote", photoTab: "Check a photo", diff: "Difference", inRange: "Within range" },
  hi: { quoteTab: "किराया लिखें", photoTab: "फ़ोटो जाँचें", diff: "अंतर", inRange: "अनुमान के अंदर" },
  kn: { quoteTab: "ದರ ನಮೂದಿಸಿ", photoTab: "ಫೋಟೋ ಪರಿಶೀಲಿಸಿ", diff: "ವ್ಯತ್ಯಾಸ", inRange: "ಅಂದಾಜಿನ ಒಳಗೆ" },
  ta: { quoteTab: "தொகையை உள்ளிடவும்", photoTab: "படத்தைச் சரிபார்", diff: "வேறுபாடு", inRange: "வரம்பிற்குள்" },
  te: { quoteTab: "ఛార్జీ రాయండి", photoTab: "ఫోటో తనిఖీ", diff: "తేడా", inRange: "పరిధిలో ఉంది" },
  mr: { quoteTab: "भाडे लिहा", photoTab: "फोटो तपासा", diff: "फरक", inRange: "अंदाजात" },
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
  const tabs = TAB_COPY[locale];
  const offered = (["auto", "cab"] as const).filter((v) => options.some((o) => o.id === v));
  const [mode, setMode] = useState<"quote" | "photo">("quote");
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

  const range = (r: Result) => formatInrRange(r.expectedMinInr, r.expectedMaxInr);
  const exactDiffText = (r: Result) => {
    if (r.quotedInr > r.expectedMaxInr) return `+${formatInr(r.quotedInr - r.expectedMaxInr)}`;
    if (r.quotedInr < r.expectedMinInr) return `−${formatInr(r.expectedMinInr - r.quotedInr)}`;
    return tabs.inRange;
  };
  const verdictHeadline = (r: Result) => {
    if (r.verdict === "far_above") return c.farAbove(formatInr(r.overInr));
    if (r.verdict === "above" || r.overInr > 0) return c.above(formatInr(r.overInr));
    return r.verdict === "below" ? c.below : c.fair;
  };
  const verdictBadgeTone = (r: Result): "metro" | "leaf" | "auto" | "signal" => {
    if (r.verdict === "far_above") return "signal";
    if (r.verdict === "above") return "auto";
    if (r.verdict === "below") return "metro";
    return "leaf";
  };

  const renderVerdict = (r: Result) => (
    <div className={`diff-in mt-3 rounded-[16px] border p-3.5 ${TONE[r.verdict]}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge tone={verdictBadgeTone(r)}>
          {r.overInr > 0 ? `+${formatInr(r.overInr)} · ${copy.above}` : exactDiffText(r)}
        </Badge>
        <span className="text-xs font-semibold text-ink-soft">{t.modes[r.vehicle]}</span>
      </div>

      <p className="mt-2 font-bold leading-snug text-ink">{verdictHeadline(r)}</p>

      <dl className="mt-2.5 grid grid-cols-3 gap-1.5 text-xs">
        <div className="rounded-xl bg-card/85 px-2.5 py-1.5 border border-line/60">
          <dt className="text-ink-soft">{copy.quote}</dt>
          <dd className="mt-0.5 font-extrabold tabular-nums text-ink">{formatInr(r.quotedInr)}</dd>
        </div>
        <div className="rounded-xl bg-card/85 px-2.5 py-1.5 border border-line/60">
          <dt className="text-ink-soft">~₹ est.</dt>
          <dd className="mt-0.5 font-extrabold tabular-nums text-ink">{range(r)}</dd>
        </div>
        <div className="rounded-xl bg-card/85 px-2.5 py-1.5 border border-line/60">
          <dt className="text-ink-soft">{tabs.diff}</dt>
          <dd className={`mt-0.5 font-extrabold tabular-nums ${r.overInr > 0 ? "text-signal" : r.verdict === "below" ? "text-metro" : "text-leaf"}`}>
            {exactDiffText(r)}
          </dd>
        </div>
      </dl>

      <FareRangeMeter
        expectedMinInr={r.expectedMinInr}
        expectedMaxInr={r.expectedMaxInr}
        quotedInr={r.quotedInr}
      />

      <p className="mt-2.5 text-xs leading-relaxed text-ink-soft">{r.vehicle === "auto" ? copy.meter : copy.cab}</p>
      {r.model ? <FareModelDetails result={r} sourceNames={sourceNames} /> : null}
      {r.vehicle === "auto" && r.overInr > 0 ? (
        <p className="mt-2 rounded-xl bg-card/80 px-3 py-2 text-xs italic text-ink">{c.say(range(r))}</p>
      ) : null}
    </div>
  );

  return (
    <Card className="rounded-[20px] p-4 sm:p-5" id="fare-check">
      <h2 className="text-lg font-extrabold text-ink">{c.title}</h2>
      <p className="mt-0.5 text-sm text-ink-soft">{c.lede}</p>

      {/* Two crisp modes: Enter a quote / Check a photo */}
      <div
        role="tablist"
        aria-label={c.title}
        className="mt-3 grid grid-cols-2 gap-1 rounded-xl border border-line bg-paper p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "quote"}
          onClick={() => setMode("quote")}
          className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
            mode === "quote" ? "bg-ink text-paper shadow-xs" : "text-ink-soft hover:text-ink"
          }`}
        >
          {tabs.quoteTab}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "photo"}
          onClick={() => setMode("photo")}
          className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
            mode === "photo" ? "bg-ink text-paper shadow-xs" : "text-ink-soft hover:text-ink"
          }`}
        >
          {tabs.photoTab}
        </button>
      </div>

      {mode === "quote" ? (
        <div role="tabpanel" className="mt-3">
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
              <span className={fieldLabel}>
                {c.quoted}
                {(request.partySize ?? 1) > 1 ? ` · ${copy.group} (${request.partySize})` : ""}
              </span>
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
          <div role="status" aria-live="polite">
            {result === "failed" ? <p className="mt-3 text-sm text-signal">{c.failed}</p> : null}
            {result && result !== "failed" ? renderVerdict(result) : null}
          </div>
        </div>
      ) : (
        <div role="tabpanel" className="mt-3">
          <PhotoFare request={request} renderVerdict={renderVerdict} embedded />
        </div>
      )}
    </Card>
  );
}

function FareModelDetails({ result, sourceNames }: { result: Result; sourceNames: SourceNames }) {
  const { t, locale } = useI18n();
  const copy = reachCopy(locale);
  const m = result.model;
  if (!m) return null;
  const rupees = (value: number | [number, number]) => (Array.isArray(value) ? formatInrRange(...value) : formatInr(value));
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
    <details className="mt-2.5 rounded-xl border border-line/70 bg-card/85 px-3 py-2 text-xs">
      <summary className="cursor-pointer font-bold text-ink">
        {copy.source} · {m.estimated ? t.move.estSuffix.trim() : t.option.tariff} · {m.vehicles} × {t.modes[result.vehicle]}
      </summary>
      <dl className="mt-2 space-y-1">
        {rows.map((row) => (
          <div className="flex justify-between gap-2 tabular-nums" key={row.label}>
            <dt className="text-ink-soft">{row.label}</dt>
            <dd className="font-semibold text-ink">{row.value}</dd>
          </div>
        ))}
      </dl>
      {m.sources.length > 0 ? <p className="mt-1.5 border-t border-line/60 pt-1.5 text-ink-soft">{publisherNames(m.sources, sourceNames).join(" · ")}</p> : null}
    </details>
  );
}
