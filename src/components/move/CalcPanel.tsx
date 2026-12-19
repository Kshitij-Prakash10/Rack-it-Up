"use client";

import type { LegExplain, OptionExplain, ScoreParts, SegmentExplain } from "@/features/transport";
import type { TransportOption } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { formatCo2, formatInr, formatInrRange } from "../format";
import { CALC_COPY, type CalcCopy } from "./calcCopy";

export type ExplainState = { status: "idle" | "loading" | "failed" } | { status: "ok"; data: LegExplain };

const km1 = (n: number) => n.toFixed(1);
const mult = (n: number) => String(Math.round(n * 100) / 100);
const PART_KEYS = ["cost", "time", "co2", "walk", "traffic", "safety", "rain"] as const;
const PART_COLOR: Record<(typeof PART_KEYS)[number], string> = {
  cost: "bg-auto",
  time: "bg-metro",
  co2: "bg-leaf",
  walk: "bg-leaf/50",
  traffic: "bg-ink-soft",
  safety: "bg-signal",
  rain: "bg-bus",
};

function FareLines({ s, c }: { s: SegmentExplain; c: CalcCopy }) {
  const k = s.calc;
  const lines: string[] = [];
  switch (k.kind) {
    case "walk":
      return <li>{c.free}</li>;
    case "auto":
      lines.push(c.meter(formatInr(k.baseInr), km1(k.baseKm), formatInr(k.perKmInr), km1(Math.max(0, s.km - k.baseKm))));
      if (k.night) lines.push(c.night(mult(k.night.multiplier), k.night.from, k.night.to));
      if (k.vehicles > 1) lines.push(`${formatInr(k.perVehicleInr)} ${c.times(k.vehicles, "autos")}`);
      break;
    case "metro":
      lines.push(c.slab(k.slabMaxKm === null ? null : String(k.slabMaxKm), formatInr(k.fareInr)));
      if (k.people > 1) lines.push(c.times(k.people, "people"));
      break;
    case "bus":
      lines.push(c.busFare(formatInr(k.baseInr), km1(k.baseKm), formatInr(k.perKmInr), formatInr(k.capInr)) + ` → ${formatInr(k.perPersonInr)}`);
      if (k.people > 1) lines.push(c.times(k.people, "people"));
      break;
    case "airport_bus":
      lines.push(c.airportBus(formatInr(k.perKmInr), formatInr(k.minInr), formatInr(k.maxInr)) + ` → ${formatInr(k.perPersonInr)}`);
      if (k.people > 1) lines.push(c.times(k.people, "people"));
      break;
    case "cab":
      lines.push(`${c.cabLow(formatInr(k.baseInr[0]), formatInr(k.perKmInr[0]), formatInr(k.perMinInr[0]), String(Math.round(k.rideMin)), km1(s.km))} → ${formatInr(k.lowInr - k.feeInr)}`);
      lines.push(`${c.cabHigh(mult(k.surge), mult(k.surgeCap))} → ${formatInr(k.highInr - k.feeInr)}`);
      if (k.feeInr > 0) lines.push(c.airportFee(formatInr(k.feeInr)));
      if (k.vehicles > 1) lines.push(c.times(k.vehicles, "cabs"));
      break;
  }
  return (
    <>
      {lines.map((l) => (
        <li key={l}>{l}</li>
      ))}
    </>
  );
}

function waitOf(s: SegmentExplain): number {
  return "waitMin" in s.calc ? Math.round(s.calc.waitMin) : 0;
}

function kmhOf(s: SegmentExplain): string | null {
  if (s.calc.kind === "walk") return String(s.calc.kmh);
  if ("kmh" in s.calc) return String(Math.round(s.calc.kmh));
  return null;
}

function ScoreBars({ parts, c }: { parts: ScoreParts; c: CalcCopy }) {
  // Bars share one scale (the largest possible part is a full weight, ≤ 1) so options compare at a glance.
  return (
    <ul className="space-y-1">
      {PART_KEYS.filter((key) => parts[key] > 0.0005).map((key) => (
        <li key={key} className="grid grid-cols-[6.5rem_1fr_2.75rem] items-center gap-2 text-xs">
          <span className="truncate text-ink-soft">{c.parts[key]}</span>
          <span className="h-2 overflow-hidden rounded-full bg-line/60" aria-hidden>
            <span className={`block h-full rounded-full ${PART_COLOR[key]}`} style={{ width: `${Math.min(100, Math.round(parts[key] * 200))}%` }} />
          </span>
          <span className="text-right font-semibold tabular-nums">{(parts[key] * 100).toFixed(1)}</span>
        </li>
      ))}
    </ul>
  );
}

function Breakdown({ leg, e, c }: { leg: LegExplain; e: OptionExplain; c: CalcCopy }) {
  const { t } = useI18n();
  const road = e.segments.some((s) => s.mode === "auto" || s.mode === "cab" || s.mode === "bus");
  return (
    <div className="mt-3 grid gap-4 text-sm sm:grid-cols-2">
      <section className="sm:col-span-2">
        <h4 className="mb-1 text-xs font-bold uppercase tracking-wide text-metro">{c.fare}</h4>
        <ol className="space-y-2">
          {e.segments.map((s, i) => (
            <li key={i} className="rounded-xl border border-line/70 bg-paper/70 p-2.5">
              <p className="flex justify-between gap-2 font-semibold">
                <span>
                  {t.modes[s.mode]} · {km1(s.km)} km
                </span>
                <span className="tabular-nums">{s.costMaxInr === 0 ? c.free : formatInrRange(s.costMinInr, s.costMaxInr)}</span>
              </p>
              {s.costMaxInr > 0 ? (
                <ul className="mt-1 space-y-0.5 text-xs text-ink-soft">
                  <FareLines s={s} c={c} />
                </ul>
              ) : null}
            </li>
          ))}
        </ol>
        <p className="mt-2 flex justify-between border-t border-line pt-2 font-bold">
          <span>{c.total}</span>
          <span className="tabular-nums">{formatInrRange(e.costMinInr, e.costMaxInr)}</span>
        </p>
      </section>

      <section>
        <h4 className="mb-1 text-xs font-bold uppercase tracking-wide text-metro">{c.time}</h4>
        <ul className="space-y-0.5 text-xs text-ink-soft">
          {e.segments.map((s, i) => {
            const wait = waitOf(s);
            return (
              <li key={i}>
                <span className="font-semibold text-ink">{t.modes[s.mode]}</span>: {wait > 0 ? `${c.wait(wait)} + ` : ""}
                {s.calc.kind === "walk" ? c.walking(s.minutes, String(s.calc.kmh)) : c.ride(Math.max(0, s.minutes - wait), kmhOf(s))}
              </li>
            );
          })}
        </ul>
        {road && leg.trafficMultiplier > 1 ? <p className="mt-1 text-xs text-ink-soft">{c.traffic(mult(leg.trafficMultiplier), leg.departAt)}</p> : null}
      </section>

      <section>
        <h4 className="mb-1 text-xs font-bold uppercase tracking-wide text-metro">{c.co2}</h4>
        <ul className="space-y-0.5 text-xs text-ink-soft">
          {e.segments
            .filter((s) => s.mode !== "walk")
            .map((s, i) => (
              <li key={i}>
                <span className="font-semibold text-ink">{t.modes[s.mode]}</span>: {c.co2Line(km1(s.km), s.gPerPkm, s.co2Units, s.mode === "auto" || s.mode === "cab" ? "vehicles" : "people")} = {formatCo2(s.co2g)}
              </li>
            ))}
          {e.segments.every((s) => s.mode === "walk") ? <li>0 g</li> : null}
        </ul>
      </section>

      <section className="sm:col-span-2">
        <h4 className="mb-1 flex items-baseline justify-between text-xs font-bold uppercase tracking-wide text-metro">
          <span>{c.rank}</span>
          <span className="normal-case tracking-normal text-ink-soft">{c.score((e.score * 100).toFixed(1))}</span>
        </h4>
        <ScoreBars parts={e.parts} c={c} />
        <p className="mt-1.5 text-xs text-ink-soft">
          {c.rankNote(t.prefsLabel[leg.preference])} {leg.night ? c.nightBoost : null}
        </p>
      </section>

      <p className="text-xs text-ink-soft sm:col-span-2">
        <span className="mr-1.5 inline-block rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-paper">{c.badge}</span>
        {c.footer}
      </p>
    </div>
  );
}

/** "How we calculated this" disclosure on one option card. The breakdown loads once per comparison. */
export function CalcPanel({ option, state, onLoad }: { option: TransportOption; state: ExplainState; onLoad: () => void }) {
  const { locale } = useI18n();
  const c = CALC_COPY[locale];
  const leg = state.status === "ok" ? state.data : null;
  const e = leg?.options.find((x) => x.id === option.id);
  // Guard: only show a breakdown whose numbers are the card's numbers.
  const matches = e && e.costMinInr === option.costMinInr && e.costMaxInr === option.costMaxInr && e.minutes === option.minutes && e.co2g === option.co2g;
  return (
    <details
      className="group mt-2 border-t border-line/70 pt-2"
      onToggle={(event) => {
        if ((event.currentTarget as HTMLDetailsElement).open && state.status === "idle") onLoad();
      }}
    >
      <summary className="cursor-pointer list-none py-1 text-sm font-semibold text-metro underline-offset-4 hover:underline">
        <span className="inline-block transition-transform group-open:rotate-90" aria-hidden>
          ▸
        </span>{" "}
        {c.open}
      </summary>
      {state.status === "loading" || state.status === "idle" ? (
        <p role="status" className="mt-2 text-sm text-ink-soft">
          {c.loading}
        </p>
      ) : state.status === "failed" ? (
        <p role="status" className="mt-2 text-sm text-ink-soft">
          {c.failed}{" "}
          <button type="button" className="font-semibold text-metro underline underline-offset-4" onClick={onLoad}>
            {c.retry}
          </button>
        </p>
      ) : leg && e && matches ? (
        <Breakdown leg={leg} e={e} c={c} />
      ) : (
        <p role="status" className="mt-2 text-sm text-ink-soft">
          {c.mismatch}
        </p>
      )}
    </details>
  );
}
