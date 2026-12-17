"use client";

import Link from "next/link";
import { addTransitionType, startTransition, useEffect, useRef, useState } from "react";
import { City, type Preference, type SafetyPref, type TransportRequestInput, type TransportResponse } from "@/lib/schemas";
import { CITY_INFO } from "@/lib/seed/cities";
import { useI18n } from "@/i18n/client";
import { errorMessage, isAbort, postJson } from "../api";
import { useLandmarks } from "../landmarks";
import { fieldLabel, inputCls, LegPicker, Segmented, Toggle } from "../LegPicker";
import { MoonIcon, PinIcon } from "../icons";
import { LegMap } from "../map/LegMap";
import { lessMotion } from "../motion/lessMotion";
import { SafetyCard } from "../SafetyCard";
import { isLateRide } from "../share";
import { TravelLoader } from "../travel/TravelLoader";
import { Badge, Button, Card, ErrorState, FareMeter, RequestBar, SkeletonStack, Spinner, buttonClass } from "../ui";
import { formatCo2, formatInrRange, formatMinutes } from "../format";
import { MOVE_COPY } from "./copy";
import type { SourceNames } from "./labels";
import { BudgetReach } from "./BudgetReach";
import { DepartureStrip } from "./DepartureStrip";
import { FareCheck } from "./FareCheck";
import { OptionCard } from "./OptionCard";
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
  const deepLinked = Boolean(initial.from && initial.to);
  const [city, setCity] = useState<City>(initial.city);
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
  // Collapse when arriving with a complete deep link; bare visits stay open until Compare.
  const [formOpen, setFormOpen] = useState(!deepLinked);
  const [rankAnnouncement, setRankAnnouncement] = useState("");
  // Results carry the exact inputs they were computed for; everything below the form reads only `data.snap`.
  const [data, setData] = useState<{ res: TransportResponse; snap: MoveSnapshot; request: TransportRequestInput } | null>(null);
  const [gate] = useState(createRequestGate);
  const autoRan = useRef(false);
  const verdictRef = useRef<HTMLHeadingElement | null>(null);

  const leg = resolveLeg({ city, from, to, all, loading: placesLoading, offline });
  const legFrom = leg.kind === "ok" || leg.kind === "invalid" ? leg.from : (from ?? "");
  const legTo = leg.kind === "ok" || leg.kind === "invalid" ? leg.to : (to ?? "");
  const current: MoveSnapshot | null = leg.kind === "ok" ? { city, from: leg.from, to: leg.to, at, partySize, preference, safety } : null;

  /** Any input change cancels the in-flight comparison so a late answer can't land under new inputs. */
  function edit(apply: () => void) {
    gate.invalidate();
    setLoading(false);
    setError(null);
    apply();
  }

  async function compare(
    overrides: Partial<Pick<MoveSnapshot, "preference" | "at" | "from" | "to">> = {},
    opts: { collapseAndFocus?: boolean; rerank?: boolean } = {},
  ) {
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
      const top = res.options.find((o) => o.id === res.recommendedId);
      const applyResult = () => {
        setData({ res, snap, request: body });
        if (opts.collapseAndFocus) setFormOpen(false);
        if (opts.rerank && top) {
          setRankAnnouncement(t.redesign.nowFirst(top.label, res.reason));
        }
      };
      if (opts.rerank) {
        startTransition(() => {
          addTransitionType("rerank");
          applyResult();
        });
      } else {
        applyResult();
      }
      if (opts.collapseAndFocus) {
        window.requestAnimationFrame(() => {
          verdictRef.current?.scrollIntoView({ behavior: lessMotion() ? "auto" : "smooth", block: "start" });
          verdictRef.current?.focus();
        });
      }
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

  const shown = data && data.snap.city === city ? data : null;
  const res = shown?.res;
  const snap = shown?.snap;
  const stale = Boolean(shown && !loading && (!current || !sameSnapshot(shown.snap, current)));
  const options = res ? [...res.options].sort((a, b) => Number(a.excluded) - Number(b.excluded) || a.rank - b.rank) : [];
  const rec = res?.options.find((o) => o.id === res.recommendedId) ?? null;
  const fromL = snap ? byId(snap.from) : undefined;
  const toL = snap ? byId(snap.to) : undefined;
  const pt = (l: typeof fromL) => (l && l.lat !== null && l.lon !== null ? { lat: l.lat, lon: l.lon, label: l.name } : null);
  const matchHref = snap ? matchHrefFor(snap) : null;
  const cityLabel = CITY_INFO[city].label;
  const priorityControl = (
    <Segmented
      label={m.matters}
      compact={!formOpen}
      value={preference}
      options={PREFS.map((value) => ({ value, label: t.prefsLabel[value] }))}
      onChange={(p) => {
        edit(() => setPreference(p));
        if (shown) void compare({ preference: p }, { rerank: true });
      }}
    />
  );

  return (
    <div className="space-y-5">
      <div className="sr-only" role="status" aria-live="polite">
        {rankAnnouncement}
      </div>
      <div>
        <h1 className="text-3xl font-extrabold sm:text-4xl">{m.title}</h1>
        <p className="mt-1 max-w-xl text-sm text-ink-soft sm:text-base">{m.lede}</p>
      </div>

      <RequestBar
        expanded={formOpen || !shown}
        onToggle={() => setFormOpen((o) => !o)}
        editLabel={t.redesign.editTrip}
        doneLabel={t.redesign.hide}
        viewTransitionName={legFrom && legTo ? `leg-${legFrom}-${legTo}` : undefined}
        summary={
          <>
            <span className="inline-flex min-w-0 max-w-full items-center gap-1.5 font-bold text-ink">
              <PinIcon size={15} className="text-metro" />
              <span className="truncate">
                {legFrom ? nameOf(legFrom) : cityLabel} → {legTo ? nameOf(legTo) : "…"}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-ink-soft">
              {safety === "high" ? <MoonIcon size={14} className="text-metro" /> : null}
              {at}
            </span>
            <span className="text-ink-soft">{t.redesign.riders(partySize)}</span>
            {safety === "high" ? <Badge tone="metro">{m.nightRules}</Badge> : null}
          </>
        }
        footer={priorityControl}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void compare({}, { collapseAndFocus: true });
          }}
        >
          <label className="block max-w-xs">
            <span className={fieldLabel}>{m.city}</span>
            <select
              className={inputCls}
              value={city}
              onChange={(e) => {
                const next = e.target.value as City;
                edit(() => {
                  setCity(next);
                  setCityInvalid(false);
                  // Endpoints and results belong to the old city: drop them and resolve the new city's defaults.
                  setFrom(null);
                  setTo(null);
                  setData(null);
                });
              }}
            >
              {City.options.map((c) => (
                <option key={c} value={c}>
                  {CITY_INFO[c].label}
                </option>
              ))}
            </select>
          </label>
          {cityInvalid ? <p className="text-xs text-ink-soft">{mc.badCity}</p> : null}
          <LegPicker
            from={legFrom}
            to={legTo}
            onFrom={(v) => edit(() => setFrom(v))}
            onTo={(v) => edit(() => setTo(v))}
            landmarks={landmarks}
          />
          {offline && city === "bengaluru" ? <p className="text-xs text-ink-soft">{m.fewPlaces}</p> : null}
          {leg.kind === "unavailable" ? (
            <p role="alert" className="rounded-2xl border border-signal/30 bg-signal-soft px-4 py-3 text-sm text-ink">
              {mc.offlineCity(cityLabel)}
            </p>
          ) : null}
          {leg.kind === "invalid" ? (
            <div role="alert" className="rounded-2xl border border-signal/30 bg-signal-soft px-4 py-3">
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
              <input type="time" className={inputCls} value={at} required onChange={(e) => {
                  const v = e.target.value;
                  edit(() => setAt(v));
                }} />
            </label>
            <label className="block">
              <span className={fieldLabel}>{t.common.people}</span>
              <select className={inputCls} value={partySize} onChange={(e) => {
                  const v = Number(e.target.value);
                  edit(() => setPartySize(v));
                }}>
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
          <Button type="submit" disabled={loading || leg.kind !== "ok"} size="lg" className="w-full sm:w-auto">
            {loading ? <Spinner /> : null}
            {m.compare}
          </Button>
        </form>
      </RequestBar>

      {error ? <ErrorState title={m.error} message={error} onRetry={() => compare()} /> : null}

      {loading && !res ? (
        <div className="space-y-3">
          <TravelLoader vehicle="metro" />
          <SkeletonStack rows={4} label={placesLoading ? mc.loadingPlaces : m.comparing} />
        </div>
      ) : null}

      {stale ? <p className="text-sm text-ink-soft" role="status">{mc.stale(m.compare)}</p> : null}

      {shown && res && snap ? (
        <div className={`grid items-start gap-5 md:grid-cols-[1fr_340px] ${loading ? "opacity-60 transition-opacity" : ""}`} aria-busy={loading}>
          <div className="min-w-0 space-y-4">
            {rec ? (
              <section className="rounded-[24px] bg-night p-4 text-on-night shadow-[var(--lift-soft)] sm:p-5" aria-labelledby="rec-heading">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm text-on-night/70">{t.common.at(nameOf(snap.from), nameOf(snap.to), snap.at)}</p>
                  <span className="ml-auto">
                    {res.reasonSource === "llm" ? (
                      <Badge tone="auto" title={m.aiReasonTitle}>{m.aiReason}</Badge>
                    ) : (
                      <Badge tone="neutral" title={m.ruleReasonTitle}>{m.ruleReason}</Badge>
                    )}
                  </span>
                </div>
                <h2 id="rec-heading" ref={verdictRef} tabIndex={-1} className="mt-2 scroll-mt-24 text-2xl font-extrabold leading-tight outline-none sm:text-3xl">
                  {rec.label}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-auto">
                  <span className="font-display text-2xl font-extrabold sm:text-3xl">
                    <FareMeter text={formatInrRange(rec.costMinInr, rec.costMaxInr)} estimated={rec.costEstimated} estLabel={m.estSuffix.trim() || "est."} />
                  </span>
                  <span className="text-base font-semibold text-on-night/90">
                    <FareMeter text={formatMinutes(rec.minutes)} />
                  </span>
                  <span className="text-sm font-medium text-on-night/75">
                    {formatCo2(rec.co2g)} CO2
                  </span>
                </div>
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

            <VehicleBoard request={shown.request} />

            <DepartureStrip
              request={shown.request}
              disabled={loading}
              onPick={(next) => {
                edit(() => setAt(next));
                void compare({ at: next }, { rerank: true });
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
            <FareCheck key={[snap.city, snap.from, snap.to, snap.at, snap.partySize].join()} request={shown.request} options={res.options} />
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
            {matchHref ? (
              <Card className="p-4">
                <h2 className="text-lg font-bold">{m.alone}</h2>
                <p className="mt-1 text-sm text-ink-soft">{m.aloneBody(snap.at)}</p>
                <Link href={matchHref} className={buttonClass("primary", "md", "mt-3 w-full")}>
                  {m.findSplit}
                </Link>
              </Card>
            ) : null}
          </aside>
        </div>
      ) : null}

      {shown && snap ? (
        <BudgetReach
          key={`${snap.city}:${snap.from}`}
          snap={snap}
          fromName={nameOf(snap.from)}
          nameOf={nameOf}
          onPick={(id) => {
            edit(() => {
              setFrom(snap.from);
              setTo(id);
            });
            void compare({ from: snap.from, to: id });
            window.scrollTo({ top: 0, behavior: lessMotion() ? "auto" : "smooth" });
          }}
        />
      ) : null}
    </div>
  );
}
