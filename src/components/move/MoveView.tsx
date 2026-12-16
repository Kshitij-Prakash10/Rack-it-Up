"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { City, type Preference, type SafetyPref, type TransportRequestInput, type TransportResponse } from "@/lib/schemas";
import { CITY_INFO } from "@/lib/seed/cities";
import { useI18n } from "@/i18n/client";
import { errorMessage, isAbort, postJson } from "../api";
import { defaultLeg, useLandmarks } from "../landmarks";
import { fieldLabel, inputCls, LegPicker, Segmented, Toggle } from "../LegPicker";
import { LegMap } from "../map/LegMap";
import { SafetyCard } from "../SafetyCard";
import { isLateRide } from "../share";
import { Badge, Button, Card, ErrorState, SkeletonStack, Spinner, buttonClass } from "../ui";
import { formatCo2, formatInrRange, formatMinutes } from "../format";
import type { SourceNames } from "./labels";
import { DepartureStrip } from "./DepartureStrip";
import { OptionCard } from "./OptionCard";
import type { MoveInitial } from "./params";

const PREFS: ReadonlyArray<Preference> = ["balanced", "cheapest", "fastest", "greenest", "safest"];

/** Rain chance above this changes the ranking (scorer RAIN_THRESHOLD), so only then is it a warning. */
const RAIN_WARN_PCT = 60;

export function MoveView({ initial, sourceNames }: { initial: MoveInitial; sourceNames: SourceNames }) {
  const { all, byId, nameOf, offline } = useLandmarks();
  const { t } = useI18n();
  const m = t.move;
  const [city, setCity] = useState<City>(initial.city);
  const landmarks = all.filter((l) => (l.city ?? "bengaluru") === city);
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [at, setAt] = useState(initial.at);
  const [preference, setPreference] = useState<Preference>(initial.preference);
  const [safety, setSafety] = useState<SafetyPref>(initial.safety);
  const [partySize, setPartySize] = useState(initial.partySize);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<{ res: TransportResponse; from: string; to: string; at: string; partySize: number; request: TransportRequestInput } | null>(null);
  const ctrl = useRef<AbortController | null>(null);

  async function compare(overrides: Partial<{ preference: Preference; at: string }> = {}) {
    if (from === to) {
      setError(t.common.samePlace);
      setLoading(false);
      return;
    }
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setLoading(true);
    setError(null);
    const departAt = overrides.at ?? at;
    const body: TransportRequestInput = {
      city,
      fromLandmarkId: from,
      toLandmarkId: to,
      from: null,
      to: null,
      departAt,
      preference: overrides.preference ?? preference,
      safety,
      partySize,
      rainCheck: true,
    };
    try {
      const res = await postJson<TransportResponse>("/api/transport", body, { signal: c.signal });
      setData({ res, from, to, at: departAt, partySize, request: body });
    } catch (e) {
      if (isAbort(e)) return;
      setError(errorMessage(e));
    } finally {
      if (ctrl.current === c) setLoading(false);
    }
  }

  // Run once on arrival (StrictMode mounts twice in dev; the cleanup cancels the first run).
  useEffect(() => {
    // Deferred so state updates happen in a callback, not the effect body.
    const t = setTimeout(() => void compare(), 0);
    return () => {
      clearTimeout(t);
      ctrl.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const res = data?.res;
  const options = res ? [...res.options].sort((a, b) => Number(a.excluded) - Number(b.excluded) || a.rank - b.rank) : [];
  const rec = res?.options.find((o) => o.id === res.recommendedId) ?? null;
  const fromL = byId(data?.from ?? from);
  const toL = byId(data?.to ?? to);
  const pt = (l: typeof fromL) => (l && l.lat !== null && l.lon !== null ? { lat: l.lat, lon: l.lon, label: l.name } : null);
  const matchHref = `/match?from=${encodeURIComponent(data?.from ?? from)}&to=${encodeURIComponent(data?.to ?? to)}&at=${encodeURIComponent(data?.at ?? at)}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-extrabold sm:text-5xl">{m.title}</h1>
        <p className="mt-2 max-w-xl text-ink-soft">{m.lede}</p>
      </div>

      <Card className="p-4">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void compare();
          }}
        >
          <label className="block max-w-xs">
            <span className={fieldLabel}>{m.city}</span>
            <select
              className={inputCls}
              value={city}
              onChange={(e) => {
                const next = e.target.value as City;
                setCity(next);
                const leg = defaultLeg(all.filter((l) => (l.city ?? "bengaluru") === next));
                if (leg) {
                  setFrom(leg.from);
                  setTo(leg.to);
                }
              }}
            >
              {City.options.map((c) => (
                <option key={c} value={c}>
                  {CITY_INFO[c].label}
                </option>
              ))}
            </select>
          </label>
          <LegPicker from={from} to={to} onFrom={setFrom} onTo={setTo} landmarks={landmarks} />
          {offline ? <p className="text-xs text-ink-soft">{m.fewPlaces}</p> : null}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-[140px_120px_1fr]">
            <label className="block">
              <span className={fieldLabel}>{t.common.leaveAt}</span>
              <input type="time" className={inputCls} value={at} required onChange={(e) => setAt(e.target.value)} />
            </label>
            <label className="block">
              <span className={fieldLabel}>{t.common.people}</span>
              <select className={inputCls} value={partySize} onChange={(e) => setPartySize(Number(e.target.value))}>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <div className="col-span-2 self-end sm:col-span-1">
              <Toggle label={m.nightRules} hint={m.nightHint} checked={safety === "high"} onChange={(v) => setSafety(v ? "high" : "standard")} />
            </div>
          </div>
          <Segmented
            label={m.matters}
            value={preference}
            options={PREFS.map((value) => ({ value, label: t.prefsLabel[value] }))}
            onChange={(p) => {
              setPreference(p);
              if (data) void compare({ preference: p });
            }}
          />
          <Button type="submit" disabled={loading} size="lg" className="w-full sm:w-auto">
            {loading ? <Spinner /> : null}
            {m.compare}
          </Button>
        </form>
      </Card>

      {error ? <ErrorState title={m.error} message={error} onRetry={() => compare()} /> : null}

      {loading && !res ? <SkeletonStack rows={4} label={m.comparing} /> : null}

      {res ? (
        <div className={`grid items-start gap-5 md:grid-cols-[1fr_340px] ${loading ? "opacity-60 transition-opacity" : ""}`} aria-busy={loading}>
          <div className="min-w-0 space-y-4">
            {rec ? (
              <section className="rounded-[22px] bg-night p-4 text-on-night sm:p-5" aria-labelledby="rec-heading">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm text-on-night/70">{t.common.at(nameOf(data!.from), nameOf(data!.to), data!.at)}</p>
                  <span className="ml-auto">
                    {res.reasonSource === "llm" ? (
                      <Badge tone="auto" title={m.aiReasonTitle}>{m.aiReason}</Badge>
                    ) : (
                      <Badge tone="neutral" title={m.ruleReasonTitle}>{m.ruleReason}</Badge>
                    )}
                  </span>
                </div>
                <h2 id="rec-heading" className="mt-2 text-2xl font-extrabold leading-tight sm:text-3xl">
                  {rec.label}
                </h2>
                <p className="mt-1 text-lg font-semibold text-auto">
                  {formatInrRange(rec.costMinInr, rec.costMaxInr)}
                  {rec.costEstimated ? m.estSuffix : ""} · {formatMinutes(rec.minutes)} · {formatCo2(rec.co2g)} CO2
                </p>
                <p className="mt-3 max-w-prose leading-relaxed text-on-night/90">{res.reason}</p>
                {res.facts.length > 0 ? (
                  <details className="group mt-3">
                    <summary className="cursor-pointer list-none text-sm font-semibold text-auto underline-offset-4 hover:underline">
                      <span className="inline-block transition-transform group-open:rotate-90" aria-hidden>
                        ▸
                      </span>{" "}
                      {m.why}
                    </summary>
                    <ul className="mt-2 space-y-1 border-l-2 border-auto/50 pl-3 text-sm text-on-night/80">
                      {res.facts.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </section>
            ) : null}

            <DepartureStrip
              request={data!.request}
              disabled={loading}
              onPick={(next) => {
                setAt(next);
                void compare({ at: next });
              }}
            />

            <div className="flex flex-wrap gap-1.5">
              <Badge tone="metro">{m.routing[res.routingSource]}</Badge>
              {res.weather.source === "open-meteo" && res.weather.precipProbability !== null ? (
                <Badge tone={res.weather.precipProbability > RAIN_WARN_PCT ? "signal" : "neutral"}>{m.rain(Math.round(res.weather.precipProbability))}</Badge>
              ) : (
                <Badge>{m.noWeather}</Badge>
              )}
              <Badge>{m.traffic(res.estTrafficLabel)}</Badge>
            </div>

            <ol className="space-y-3" aria-label={m.allOptions}>
              {options.map((o) => (
                <OptionCard key={o.id} option={o} recommended={o.id === res.recommendedId} routingSource={res.routingSource} sourceNames={sourceNames} />
              ))}
            </ol>
          </div>

          <aside className="space-y-3 md:sticky md:top-20">
            <LegMap from={pt(fromL)} to={pt(toL)} />
            {rec && isLateRide(data!.at) ? (
              <SafetyCard
                rideText={m.rideMessage(
                  rec.label,
                  nameOf(data!.from),
                  nameOf(data!.to),
                  data!.at,
                  `${rec.costEstimated ? "~" : ""}${formatInrRange(rec.costMinInr, rec.costMaxInr)}`,
                )}
              />
            ) : null}
{city === "bengaluru" ? (
            <Card className="p-4">
              <h2 className="text-lg font-bold">{m.alone}</h2>
              <p className="mt-1 text-sm text-ink-soft">{m.aloneBody(data!.at)}</p>
              <Link href={matchHref} className={buttonClass("primary", "md", "mt-3 w-full")}>
                {m.findSplit}
              </Link>
            </Card>
            ) : null}
          </aside>
        </div>
      ) : null}
    </div>
  );
}
