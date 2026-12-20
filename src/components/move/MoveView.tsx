"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { City, Preference, SafetyPref, TransportRequestInput, TransportResponse } from "@/lib/schemas";
import { CITY_INFO } from "@/lib/seed/cities";
import { CityRoutePicker, IntercityResults, cityRouteCopy } from "./CityRoute";
import { RaceBars } from "./RaceBars";
import { useI18n } from "@/i18n/client";
import { errorMessage, isAbort, postJson } from "../api";
import { useLandmarks } from "../landmarks";
import { fieldLabel, inputCls, LegPicker, Segmented, Toggle } from "../LegPicker";
import { LegMap } from "../map/LegMap";
import { SafetyCard } from "../SafetyCard";
import { lessMotion } from "../motion/lessMotion";
import { isLateRide } from "../share";
import { Badge, Button, Card, ErrorState, SkeletonStack, Spinner, buttonClass } from "../ui";
import { formatCo2, formatInrRange, formatMinutes } from "../format";
import { MOVE_COPY } from "./copy";
import { FARE_COPY } from "./fareCopy";
import type { SourceNames } from "./labels";
import { BudgetReach, ReachMetrics } from "./BudgetReach";
import type { ReachPlace } from "@/features/transport/reach";
import { reachCopy } from "./reachCopy";
import { DepartureStrip } from "./DepartureStrip";
import { FareCheck } from "./FareCheck";
import { OptionCard } from "./OptionCard";
import type { ExplainState } from "./CalcPanel";
import { CALC_COPY } from "./calcCopy";
import type { LegExplain } from "@/features/transport";
import type { MoveInitial } from "./params";
import { VehicleBoard } from "./VehicleBoard";
import { createRequestGate, matchHrefFor, resolveLeg, sameSnapshot, type MoveSnapshot } from "./resolve";

const PREFS: ReadonlyArray<Preference> = ["balanced", "cheapest", "fastest", "greenest", "safest"];

/** Rain chance above this changes the ranking (scorer RAIN_THRESHOLD), so only then is it a warning. */
const RAIN_WARN_PCT = 60;

export function MoveView({ initial, sourceNames }: { initial: MoveInitial; sourceNames: SourceNames }) {
  const { all, byId, nameOf, offline, loading: placesLoading } = useLandmarks();
  const { t, locale } = useI18n();
  const m = t.move;
  const mc = MOVE_COPY[locale];
  const [city, setCity] = useState<City>(initial.city);
  const [toCity, setToCity] = useState<City>(initial.toCity);
  const local = city === toCity;
  const [cityInvalid, setCityInvalid] = useState(initial.cityInvalid);
  const landmarks = all.filter((l) => (l.city ?? "bengaluru") === city);
  // `null` = not chosen: resolved from this city's own places, never another city's defaults.
  const [from, setFrom] = useState<string | null>(initial.from);
  const [to, setTo] = useState<string | null>(initial.to);
  const [at, setAt] = useState(initial.at);
  const [preference, setPreference] = useState<Preference>(initial.preference);
  const [safety, setSafety] = useState<SafetyPref>(initial.safety);
  const [partySize, setPartySize] = useState(initial.partySize);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Results carry the exact inputs they were computed for; everything below the form reads only `data.snap`.
  const [data, setData] = useState<{ res: TransportResponse; snap: MoveSnapshot; request: TransportRequestInput } | null>(null);
  // "How we calculated this": loaded once per comparison, on the first panel opened.
  const [explain, setExplain] = useState<{ of: NonNullable<typeof data>; state: ExplainState } | null>(null);
  const [gate] = useState(createRequestGate);
  const [budgetPick, setBudgetPick] = useState<{ place: ReachPlace; budget: number; snap: MoveSnapshot } | null>(null);
  const autoRan = useRef(false);

  const leg = resolveLeg({ city, from, to, all, loading: placesLoading, offline });
  const legFrom = leg.kind === "ok" || leg.kind === "invalid" ? leg.from : (from ?? "");
  const legTo = leg.kind === "ok" || leg.kind === "invalid" ? leg.to : (to ?? "");
  const current: MoveSnapshot | null = local && leg.kind === "ok" ? { city, from: leg.from, to: leg.to, at, partySize, preference, safety } : null;

  /** Any input change cancels the in-flight comparison so a late answer can't land under new inputs. */
  function edit(apply: () => void) {
    gate.invalidate();
    setLoading(false);
    setError(null);
    setBudgetPick(null);
    apply();
  }

  async function compare(overrides: Partial<Pick<MoveSnapshot, "preference" | "at" | "from" | "to">> = {}) {
    if (!current) {
      // Correction or unavailable state is already on screen; nothing valid to send.
      gate.invalidate();
      setLoading(false);
      return;
    }
    const snap: MoveSnapshot = { ...current, ...overrides };
    if (snap.from === snap.to) {
      gate.invalidate();
      setError(t.common.samePlace);
      setLoading(false);
      return;
    }
    const ticket = gate.begin();
    setLoading(true);
    setError(null);
    const body: TransportRequestInput = {
      city: snap.city,
      fromLandmarkId: snap.from,
      toLandmarkId: snap.to,
      from: null,
      to: null,
      departAt: snap.at,
      preference: snap.preference,
      safety: snap.safety,
      partySize: snap.partySize,
      rainCheck: true,
    };
    try {
      const res = await postJson<TransportResponse>("/api/transport", body, { signal: ticket.signal });
      if (!ticket.current()) return;
      setData({ res, snap, request: body });
    } catch (e) {
      if (!ticket.current() || isAbort(e)) return;
      // Don't leave an earlier trip's fares next to this failure.
      setData(null);
      setError(errorMessage(e));
    } finally {
      if (ticket.current()) setLoading(false);
    }
  }

  // Compare once on arrival, after the place list has loaded so defaults come from the selected city.
  // StrictMode mounts twice in dev: the cleanup cancels the first timer and the second run schedules again.
  useEffect(() => {
    if (placesLoading || autoRan.current) return;
    // Deferred so state updates happen in a callback, not the effect body.
    const timer = setTimeout(() => {
      autoRan.current = true;
      void compare();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placesLoading]);

  useEffect(() => () => gate.invalidate(), [gate]);

  const shown = local && data && data.snap.city === city ? data : null;
  const res = shown?.res;
  const explainState: ExplainState = shown && explain?.of === shown ? explain.state : { status: "idle" };
  async function loadExplain() {
    const target = shown;
    if (!target) return;
    setExplain({ of: target, state: { status: "loading" } });
    try {
      const leg = await postJson<LegExplain>("/api/transport/explain", { ...target.request, precipProbability: target.res.weather.precipProbability });
      setExplain((cur) => (cur?.of === target ? { of: target, state: { status: "ok", data: leg } } : cur));
    } catch {
      setExplain((cur) => (cur?.of === target ? { of: target, state: { status: "failed" } } : cur));
    }
  }
  const snap = shown?.snap;
  const stale = Boolean(shown && !loading && (!current || !sameSnapshot(shown.snap, current)));
  const picked = budgetPick && snap && sameSnapshot(budgetPick.snap, snap) ? budgetPick : null;
  const options = res ? [...res.options].sort((a, b) => Number(a.excluded) - Number(b.excluded) || a.rank - b.rank) : [];
  const eligible = options.filter((o) => !o.excluded);
  const cheapestId = eligible.length >= 2 ? eligible.reduce((best, o) => (o.costMaxInr < best.costMaxInr ? o : best)).id : null;
  const fastestId = eligible.length >= 2 ? eligible.reduce((best, o) => (o.minutes < best.minutes ? o : best)).id : null;
  const greenestId = eligible.length >= 2 ? eligible.reduce((best, o) => (o.co2g < best.co2g ? o : best)).id : null;
  const rec = res?.options.find((o) => o.id === res.recommendedId) ?? null;
  const fromL = snap ? byId(snap.from) : undefined;
  const toL = snap ? byId(snap.to) : undefined;
  const pt = (l: typeof fromL) => (l && l.lat !== null && l.lon !== null ? { lat: l.lat, lon: l.lon, label: l.name } : null);
  const matchHref = snap ? matchHrefFor(snap) : null;
  const cityLabel = CITY_INFO[city].label;
  const fareCopy = FARE_COPY[locale];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">{t.ui.moveKicker}</p>
        <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">
          {m.title}{" "}
          <span className="text-gradient">
            {local
              ? t.ui.moveTitleEm(t.names.cities[city] ?? cityLabel)
              : `${t.names.cities[city] ?? cityLabel} → ${t.names.cities[toCity] ?? CITY_INFO[toCity].label}`}
          </span>
        </h1>
        <p className="mt-2 max-w-2xl text-ink-soft">{local ? m.lede : cityRouteCopy[locale].intro}</p>
      </div>

      {/* Connected route selector: FROM CITY ⇄ TO CITY + local leg details */}
      <Card className="space-y-4 rounded-[20px] p-4 sm:p-5">
        <CityRoutePicker
          from={city}
          to={toCity}
          onChange={(newFrom, newTo) => {
            if (newFrom === city && newTo === toCity) return;
            edit(() => {
              if (newFrom !== city) setFrom(null);
              if (newTo !== toCity) setTo(null);
              setCity(newFrom);
              setToCity(newTo);
              setCityInvalid(false);
              setData(null);
              setExplain(null);
            });
          }}
        />
        {cityInvalid ? <p role="status" className="text-sm text-ink-soft">{cityRouteCopy[locale].invalid}</p> : null}

        {local ? (
          <form
            className="space-y-4 border-t border-line/80 pt-4"
            onSubmit={(e) => {
              e.preventDefault();
              void compare();
            }}
          >
            <LegPicker
              from={legFrom}
              to={legTo}
              onFrom={(v) => edit(() => setFrom(v))}
              onTo={(v) => edit(() => setTo(v))}
              landmarks={landmarks}
            />
            {offline && city === "bengaluru" ? <p className="text-xs text-ink-soft">{m.fewPlaces}</p> : null}
            {leg.kind === "unavailable" ? (
              <p role="alert" className="rounded-xl border border-signal/30 bg-signal-soft px-4 py-3 text-sm text-ink">
                {mc.offlineCity(cityLabel)}
              </p>
            ) : null}
            {leg.kind === "invalid" ? (
              <div role="alert" className="rounded-xl border border-signal/30 bg-signal-soft px-4 py-3">
                {leg.badFrom ? <p className="text-sm font-semibold text-signal">{mc.foreign(nameOf(leg.from), cityLabel)}</p> : null}
                {leg.badTo ? <p className="text-sm font-semibold text-signal">{mc.foreign(nameOf(leg.to), cityLabel)}</p> : null}
                <p className="mt-0.5 text-sm text-ink">{mc.fixHint(cityLabel)}</p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-2"
                  onClick={() =>
                    edit(() => {
                      if (leg.badFrom) setFrom(null);
                      if (leg.badTo) setTo(null);
                    })
                  }
                >
                  {mc.useSuggested}
                </Button>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-[140px_120px_1fr]">
              <label className="block">
                <span className={fieldLabel}>{t.common.leaveAt}</span>
                <input
                  type="time"
                  className={inputCls}
                  value={at}
                  required
                  onChange={(e) => {
                    const v = e.target.value;
                    edit(() => setAt(v));
                  }}
                />
              </label>
              <label className="block">
                <span className={fieldLabel}>{t.common.people}</span>
                <select
                  className={inputCls}
                  value={partySize}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    edit(() => setPartySize(v));
                  }}
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <div className="col-span-2 self-end sm:col-span-1">
                <Toggle label={m.nightRules} hint={m.nightHint} checked={safety === "high"} onChange={(v) => edit(() => setSafety(v ? "high" : "standard"))} />
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-3">
              <Segmented
                label={m.matters}
                value={preference}
                options={PREFS.map((value) => ({ value, label: t.prefsLabel[value] }))}
                onChange={(p) => {
                  edit(() => setPreference(p));
                  if (shown) void compare({ preference: p });
                }}
              />
              <Button type="submit" disabled={loading || leg.kind !== "ok"} size="lg" className="w-full sm:w-auto">
                {loading ? <Spinner /> : null}
                {m.compare}
              </Button>
            </div>
          </form>
        ) : null}
      </Card>

      {!local ? <IntercityResults from={city} to={toCity} /> : (
      <>
      {error ? <ErrorState title={m.error} message={error} onRetry={() => compare()} /> : null}

      {loading && !res ? <SkeletonStack rows={4} label={placesLoading ? mc.loadingPlaces : m.comparing} /> : null}

      {stale ? <p className="text-sm text-ink-soft" role="status">{mc.stale(m.compare)}</p> : null}

      {shown && res && snap ? (
        <div className={`grid items-start gap-5 md:grid-cols-[1fr_340px] ${loading ? "opacity-60 transition-opacity" : ""}`} aria-busy={loading}>
          <div className="min-w-0 space-y-4">
            {picked ? (
              <Card className="rounded-[20px] border-metro p-4">
                <Badge tone="metro">{reachCopy(locale).selected}</Badge>
                <h2 className="my-1 text-xl font-bold">{nameOf(picked.place.landmarkId)}</h2>
                <ReachMetrics place={picked.place} budget={picked.budget} />
              </Card>
            ) : null}

            {rec && !picked ? (
              <section className="sj-rise relative overflow-hidden rounded-[20px] bg-night p-4 text-on-night sm:p-5" aria-labelledby="rec-heading">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm text-on-night/75">{t.common.at(nameOf(snap.from), nameOf(snap.to), snap.at)}</p>
                  <span className="ml-auto">
                    {res.reasonSource === "llm" ? (
                      <Badge tone="auto" title={m.aiReasonTitle} className="border-auto-deep! bg-auto! text-on-auto!">{m.aiReason}</Badge>
                    ) : (
                      <Badge tone="neutral" title={m.ruleReasonTitle}>{m.ruleReason}</Badge>
                    )}
                  </span>
                </div>
                <h2 id="rec-heading" className="mt-2 text-2xl font-extrabold leading-tight sm:text-3xl">
                  {rec.label}
                </h2>
                <p className="mt-1 text-lg font-semibold tabular-nums text-auto">
                  {formatInrRange(rec.costMinInr, rec.costMaxInr)}
                  {rec.costEstimated ? m.estSuffix : ""} · {formatMinutes(rec.minutes)} · {formatCo2(rec.co2g)} CO₂
                </p>
                <p className="mt-3 max-w-prose leading-relaxed text-on-night/90">{res.reason}</p>
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-on-night/25 px-2.5 py-0.5 text-xs font-semibold text-on-night/80">
                  <span aria-hidden>🧮</span> {CALC_COPY[locale].badge}
                </p>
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

            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="metro">{m.routing[res.routingSource]}</Badge>
              {res.weather.source === "open-meteo" && res.weather.precipProbability !== null ? (
                <Badge tone={res.weather.precipProbability > RAIN_WARN_PCT ? "signal" : "neutral"}>{m.rain(Math.round(res.weather.precipProbability))}</Badge>
              ) : (
                <Badge>{m.noWeather}</Badge>
              )}
              <Badge>{m.traffic(res.estTrafficLabel)}</Badge>
              <a
                href="#fare-check"
                className="ml-auto rounded-full border border-metro/35 bg-metro-soft px-3 py-1 text-xs font-bold text-metro hover:border-metro"
              >
                {fareCopy.check.title} ↓
              </a>
            </div>

            <RaceBars options={res.options} recommendedId={picked ? "" : res.recommendedId} />

            <ol className="stagger space-y-3" aria-label={m.allOptions}>
              {options.map((o) => (
                <OptionCard
                  key={o.id}
                  option={o}
                  recommended={!picked && o.id === res.recommendedId}
                  highlights={{
                    cheapest: o.id === cheapestId,
                    fastest: o.id === fastestId,
                    greenest: o.id === greenestId,
                  }}
                  routingSource={res.routingSource}
                  sourceNames={sourceNames}
                  explain={{ state: explainState, load: () => void loadExplain() }}
                />
              ))}
            </ol>

            {/* Secondary ride details neatly grouped & expandable */}
            <div className="space-y-3">
              <details className="group rounded-[20px] border border-line bg-card">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3.5 text-base font-extrabold text-ink sm:px-5">
                  <span>{fareCopy.board.title}</span>
                  <span aria-hidden className="text-sm text-ink-soft transition-transform group-open:rotate-90">▸</span>
                </summary>
                <div className="px-2 pb-2">
                  <VehicleBoard request={shown.request} />
                </div>
              </details>

              <details className="group rounded-[20px] border border-line bg-card">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3.5 text-base font-extrabold text-ink sm:px-5">
                  <span>{m.times.title}</span>
                  <span aria-hidden className="text-sm text-ink-soft transition-transform group-open:rotate-90">▸</span>
                </summary>
                <div className="px-2 pb-2">
                  <DepartureStrip
                    request={shown.request}
                    disabled={loading}
                    onPick={(next) => {
                      edit(() => setAt(next));
                      void compare({ at: next });
                    }}
                  />
                </div>
              </details>
            </div>
          </div>

          <aside className="space-y-3.5 md:sticky md:top-20">
            <LegMap from={pt(fromL)} to={pt(toL)} />
            {current && sameSnapshot(snap, current) ? (
              <FareCheck
                key={[snap.city, snap.from, snap.to, snap.at, snap.partySize, snap.safety].join()}
                request={shown.request}
                options={res.options}
                sourceNames={sourceNames}
              />
            ) : null}
            {rec && isLateRide(snap.at) ? (
              <SafetyCard
                rideText={m.rideMessage(
                  rec.label,
                  nameOf(snap.from),
                  nameOf(snap.to),
                  snap.at,
                  `${rec.costEstimated ? "~" : ""}${formatInrRange(rec.costMinInr, rec.costMaxInr)}`,
                )}
              />
            ) : null}
            <Card className="rounded-[20px] p-4">
              <h2 className="text-lg font-bold">{m.alone}</h2>
              {matchHref ? (
                <>
                  <p className="mt-1 text-sm text-ink-soft">{m.aloneBody(snap.at)}</p>
                  <Link href={matchHref} className={buttonClass("primary", "md", "mt-3 w-full")}>
                    {m.findSplit}
                  </Link>
                </>
              ) : (
                <p className="mt-1 text-sm text-ink-soft">
                  Ride-split demo profiles are Bengaluru-only for now, so Match isn&apos;t shown for {CITY_INFO[snap.city].label}. Fares and rankings above are computed for this city (estimates are marked ~₹ est.).
                </p>
              )}
            </Card>
          </aside>
        </div>
      ) : null}

      {shown && current ? (
        <BudgetReach
          key={`${current.city}:${current.from}`}
          snap={current}
          fromName={nameOf(current.from)}
          nameOf={nameOf}
          onPick={(place, budget) => {
            const active = { ...current, to: place.landmarkId };
            edit(() => {
              setFrom(active.from);
              setTo(active.to);
            });
            setBudgetPick({ snap: active, place, budget });
            void compare({ from: active.from, to: active.to });
            window.scrollTo({ top: 0, behavior: lessMotion() ? "auto" : "smooth" });
          }}
        />
      ) : null}
      </>
      )}
    </div>
  );
}
