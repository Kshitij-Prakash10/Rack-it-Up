"use client";

import { useEffect, useState } from "react";
import type { VehicleFares } from "@/features/transport/vehicles";
import type { TransportRequestInput } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { postJson } from "../api";
import { formatInr, formatInrRange, formatMinutes, MODE_META } from "../format";
import { Segmented } from "../LegPicker";
import { Badge, Card, EstBadge } from "../ui";
import { FARE_COPY } from "./fareCopy";

/** Trips covered by each view. A working month is 22 days, there and back. */
const TRIPS = { once: 1, back: 2, month: 44 } as const;
type Cover = keyof typeof TRIPS;

/** Cheapest ride for each kind of vehicle. An extra: if it can't load, the comparison stands without it. */
export function VehicleBoard({ request }: { request: TransportRequestInput }) {
  const { t, locale } = useI18n();
  const c = FARE_COPY[locale].board;
  const [cover, setCover] = useState<Cover>("once");
  const [loaded, setLoaded] = useState<{ request: TransportRequestInput; fares: VehicleFares | null } | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    postJson<VehicleFares>("/api/transport/vehicles", request, { signal: ctrl.signal })
      .then((fares) => setLoaded({ request, fares }))
      .catch(() => {
        if (!ctrl.signal.aborted) setLoaded({ request, fares: null });
      });
    return () => ctrl.abort();
  }, [request]);

  const fares = loaded?.fares;
  if (!fares) return null;
  const stale = loaded.request !== request;
  const trips = TRIPS[cover];
  const dearest = Math.max(1, ...fares.vehicles.map((v) => (v.available && v.ride ? v.ride.costMaxInr : 0)));

  return (
    <Card className={`p-4 sm:p-5 ${stale ? "opacity-60" : ""}`} aria-busy={stale}>
      <h2 className="text-xl font-extrabold">{c.title}</h2>
      <p className="mb-3 mt-1 text-sm text-ink-soft">{c.lede}</p>
      <Segmented label={c.cover} value={cover} options={(Object.keys(TRIPS) as Cover[]).map((value) => ({ value, label: c[value] }))} onChange={setCover} />
      <ul className="mt-3 divide-y divide-line">
        {fares.vehicles.map(({ vehicle, ride, available, reason, cheaperAt }) => (
          <li key={vehicle} className={`grid grid-cols-[2.5rem_1fr_auto] items-center gap-x-3 py-3 ${available ? "" : "opacity-65"}`}>
            <span aria-hidden className="grid h-10 w-10 place-items-center rounded-full border border-line bg-paper text-xl">{MODE_META[vehicle].emoji}</span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-1.5 font-bold">
                {t.modes[vehicle]}
                {vehicle === fares.cheapest ? <Badge tone="leaf">{c.cheapest}</Badge> : null}
                {vehicle === fares.fastest ? <Badge tone="metro">{c.fastest}</Badge> : null}
              </p>
              <p className="text-sm text-ink-soft">
                {ride ? `${ride.label} · ${formatMinutes(ride.minutes)}` : c.missing}
              </p>
              {!available && reason ? <p className="text-sm text-signal">{t.option.notSuggested(reason)}</p> : null}
              {available && ride ? (
                <div aria-hidden className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper">
                  {/* Solid to the low end of the fare, lighter to the high end. */}
                  <div className="relative h-full rounded-full" style={{ width: `${Math.max(2, (ride.costMaxInr / dearest) * 100)}%`, background: `color-mix(in oklab, ${MODE_META[vehicle].color} 45%, var(--color-card))` }}>
                    <div className="h-full rounded-full ring-1 ring-ink/40" style={{ width: `${ride.costMaxInr ? (ride.costMinInr / ride.costMaxInr) * 100 : 100}%`, background: MODE_META[vehicle].color }} />
                  </div>
                </div>
              ) : null}
              {cheaperAt ? <p className="mt-1 text-xs font-semibold text-leaf">{c.cheaperAt(formatInr(Math.round(cheaperAt.inrSaved / 10) * 10), cheaperAt.at)}</p> : null}
            </div>
            {ride && available ? (
              <div className="text-right">
                <p className="font-display text-lg font-extrabold leading-tight sm:text-xl">
                  {ride.costMaxInr === 0 ? c.free : formatInrRange(ride.costMinInr * trips, ride.costMaxInr * trips)}
                </p>
                {fares.partySize > 1 && ride.costMaxInr > 0 ? <p className="text-xs text-ink-soft">{c.each(formatInrRange(ride.perHeadMinInr * trips, ride.perHeadMaxInr * trips))}</p> : null}
                {/* A repeated fare is an estimate even when one trip is an official tariff. */}
                {ride.costEstimated || (trips > 1 && ride.costMaxInr > 0) ? <span className="mt-0.5 inline-block"><EstBadge /></span> : null}
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {cover === "once" ? null : <p className="mt-2 text-xs text-ink-soft">{c.note}</p>}
    </Card>
  );
}
