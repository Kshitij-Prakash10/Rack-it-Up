"use client";

import { useEffect, useRef, useState } from "react";
import { CAPACITY } from "@/features/matcher/split";
import type { AgeBand, Gender, MatchRequestInput, MatchResponse, Split, TravelStyle, Vehicle } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import type { Messages } from "@/i18n/messages";
import { errorMessage, isAbort, postJson } from "../api";
import { useLandmarks } from "../landmarks";
import { fieldLabel, inputCls, LegPicker, Segmented, Toggle } from "../LegPicker";
import { PinIcon, ShieldIcon, SplitIcon } from "../icons";
import { lessMotion } from "../motion/lessMotion";
import { TravelLoader } from "../travel/TravelLoader";
import { Badge, Button, Card, ErrorState, FareMeter, RequestBar, SkeletonStack, Spinner } from "../ui";
import { formatInr, formatInrRange } from "../format";
import { CompanionCard } from "./CompanionCard";
import { MATCH_COPY } from "./copy";
import { savingRange } from "./params";

const INTERESTS = ["food", "history", "culture", "nature", "shopping", "nightlife", "spiritual", "music", "tech", "photography"];
const AGE_BANDS: ReadonlyArray<{ value: AgeBand; label: string }> = [
  { value: "18-21", label: "18–21" },
  { value: "22-25", label: "22–25" },
  { value: "26-30", label: "26–30" },
  { value: "31+", label: "31+" },
];
const GENDERS: ReadonlyArray<Gender> = ["woman", "man", "nonbinary"];
const VEHICLES: ReadonlyArray<Vehicle> = ["cab", "auto"];
const STYLES: TravelStyle[] = ["budget", "explorer", "relaxed", "foodie", "culture"];

function compareToSolo({ perHeadMinInr, perHeadMaxInr, bestSoloInr }: Split, m: Messages["match"]) {
  if (perHeadMaxInr < bestSoloInr) return m.cheaper;
  if (perHeadMinInr > bestSoloInr) return m.soloLower;
  if (perHeadMinInr === perHeadMaxInr) return m.equal;
  return m.straddle;
}

export function MatchView({ initial }: { initial: { from: string; to: string; at: string } }) {
  const { landmarks, nameOf, byId } = useLandmarks();
  const { t, locale } = useI18n();
  const m = t.match;
  const k = MATCH_COPY[locale];
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [at, setAt] = useState(initial.at);
  const [windowMinutes, setWindowMinutes] = useState(20);
  const [vehicle, setVehicle] = useState<Vehicle>("cab");
  const [ageBand, setAgeBand] = useState<AgeBand>("18-21");
  const [gender, setGender] = useState<Gender>("woman");
  const [sameGenderOnly, setSameGenderOnly] = useState(true);
  const [interests, setInterests] = useState<string[]>(["food", "culture"]);
  const [budget, setBudget] = useState<string>("1500");
  const [style, setStyle] = useState<TravelStyle | "">("budget");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<{ res: MatchResponse; from: string; to: string; at: string } | null>(null);
  const [blocked, setBlocked] = useState<Set<string>>(new Set());
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const ctrl = useRef<AbortController | null>(null);
  const resultsRef = useRef<HTMLHeadingElement | null>(null);

  const shareVersion = useRef(0);

  function clearShare() {
    shareVersion.current++;
    setShareNote(null);
  }

  function block(profileId: string) {
    clearShare();
    setBlocked((previous) => new Set(previous).add(profileId));
  }

  function clearResults() {
    ctrl.current?.abort();
    clearShare();
    setData(null);
    setLoading(false);
    setError(null);
  }

  async function find(collapseAndFocus = false) {
    clearResults();
    if (from === to) {
      setError(t.common.samePlace);
      setLoading(false);
      return;
    }
    const c = new AbortController();
    ctrl.current = c;
    setLoading(true);
    const n = budget.trim() === "" ? null : Math.round(Number(budget));
    const body: MatchRequestInput = {
      city: "bengaluru",
      fromLandmarkId: from,
      toLandmarkId: to,
      departAt: at,
      windowMinutes,
      vehicle,
      user: {
        ageBand,
        gender,
        sameGenderOnly,
        interests,
        dailyBudgetInr: n !== null && Number.isFinite(n) && n >= 0 ? n : null,
        style: style === "" ? null : style,
      },
    };
    try {
      const res = await postJson<MatchResponse>("/api/match", body, { signal: c.signal });
      if (!c.signal.aborted) {
        setData({ res, from, to, at });
        if (collapseAndFocus) {
          setFormOpen(false);
          window.requestAnimationFrame(() => {
            resultsRef.current?.scrollIntoView({ behavior: lessMotion() ? "auto" : "smooth", block: "start" });
            resultsRef.current?.focus();
          });
        }
      }
    } catch (e) {
      if (c.signal.aborted || isAbort(e)) return;
      setError(errorMessage(e));
    } finally {
      if (ctrl.current === c) setLoading(false);
    }
  }

  // Run once on arrival (StrictMode mounts twice in dev; the cleanup cancels the first run).
  useEffect(() => {
    // Deferred so state updates happen in a callback, not the effect body.
    const t = setTimeout(() => void find(false), 0);
    return () => {
      clearTimeout(t);
      ctrl.current?.abort();
      shareVersion.current = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const res = data?.res;
  const companions = res?.companions.filter((c) => !blocked.has(c.profileId)).slice(0, 3) ?? [];
  // Every split number is the matcher's own (API) output; the UI never recomputes fares.
  const split = res && companions.length > 0 ? res.split : null;
  const cheaper = split?.cheaperThanSolo ?? false;
  const saving = split ? savingRange(split) : null;
  // The split seats you plus as many top companions as the vehicle holds.
  const seatsForOthers = split ? split.riders - 1 : 0;
  const inSplit = new Set(res ? res.companions.slice(0, seatsForOthers).map((c) => c.profileId) : []);
  // Blocking someone the matcher counted makes its split stale; say so instead of re-deriving fares here.
  const stale = [...inSplit].some((id) => blocked.has(id));
  const yourShare = split ? formatInrRange(split.perHeadMinInr, split.perHeadMaxInr) : "";
  const fitNote = split && companions.length > seatsForOthers
    ? m.fit(seatsForOthers, split.vehicle, CAPACITY[split.vehicle], split.riders)
    : null;
  const fromL = data ? byId(data.from) : undefined;
  const meetingPoint = fromL?.publicPickup
    ? m.pickupOfficial(fromL.name)
    : data
        ? m.pickupPublic(nameOf(data.from))
        : "";

  async function share() {
    if (!data || !split) return;
    clearShare();
    const version = shareVersion.current;
    const fare = formatInrRange(split.perHeadMinInr, split.perHeadMaxInr);
    const text = m.shareText(nameOf(data.from), nameOf(data.to), data.at, split.riders, t.modes[split.vehicle], fare);
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: m.shareTitle, text });
        if (version === shareVersion.current) setShareNote(m.shared);
        return;
      } catch (e) {
        if (version !== shareVersion.current || isAbort(e)) return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      if (version === shareVersion.current) setShareNote(m.copied);
    } catch {
      if (version === shareVersion.current) setShareNote(text);
    }
  }

  function toggleInterest(interest: string) {
    clearResults();
    setInterests((current) => current.includes(interest)
      ? current.filter((item) => item !== interest)
      : [...current, interest]);
  }

  const seatedCompanions = res ? res.companions.slice(0, seatsForOthers).filter((c) => !blocked.has(c.profileId)) : [];
  const totalSeats = split ? CAPACITY[split.vehicle] : CAPACITY[vehicle];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold sm:text-4xl">{m.title}</h1>
          <p className="mt-1 max-w-xl text-sm text-ink-soft sm:text-base">{m.lede}</p>
        </div>
        <Badge tone="auto" className="text-xs">
          {m.demo}
        </Badge>
      </div>

      {/* Condensed honest-scope disclaimer: full detail behind a disclosure */}
      <details className="rounded-[16px] border border-auto-deep/25 bg-auto/12 px-4 py-2.5 text-sm">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 font-semibold text-ink">
          <span className="inline-flex items-center gap-1.5">
            <ShieldIcon size={15} className="text-auto-deep" />
            {k.scopeTitle}
          </span>
          <span className="text-xs font-semibold text-metro underline underline-offset-4">What’s fictional here?</span>
        </summary>
        <p className="mt-2 text-ink-soft">{k.scopeBody}</p>
        <p className="mt-1 font-semibold text-ink">{k.noContact}</p>
      </details>

      <RequestBar
        expanded={formOpen || (!res && !loading)}
        onToggle={() => setFormOpen((o) => !o)}
        editLabel={t.redesign.editRide}
        doneLabel={t.redesign.hide}
        summary={
          <>
            <span className="inline-flex min-w-0 max-w-full items-center gap-1.5 font-bold text-ink">
              <PinIcon size={15} className="text-metro" />
              <span className="truncate">
                {nameOf(from)} → {nameOf(to)}
              </span>
            </span>
            <span className="text-ink-soft">
              {at} · ±{windowMinutes}m
            </span>
            <span className="inline-flex items-center gap-1 text-ink-soft">
              <SplitIcon size={14} className="text-metro" />
              {t.modes[vehicle]}
            </span>
            {sameGenderOnly ? (
              <Badge tone="leaf">{gender === "woman" ? m.womenOnly : m.sameGender}</Badge>
            ) : null}
          </>
        }
      >
        <form
          className="grid gap-4 md:grid-cols-2"
          onChange={clearResults}
          onSubmit={(e) => {
            e.preventDefault();
            void find(true);
          }}
        >
        <Card className="space-y-4 p-4">
          <h2 className="text-lg font-bold">{m.yourRide}</h2>
          <LegPicker
            from={from}
            to={to}
            onFrom={(id) => {
              // Swapping endpoints bypasses the form change event.
              clearResults();
              setFrom(id);
            }}
            onTo={setTo}
            landmarks={landmarks}
          />
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className={fieldLabel}>{t.common.leaveAt}</span>
              <input type="time" className={inputCls} value={at} required onChange={(e) => setAt(e.target.value)} />
            </label>
            <label className="block">
              <span className={fieldLabel}>{m.within}</span>
              <select className={inputCls} value={windowMinutes} onChange={(e) => setWindowMinutes(Number(e.target.value))}>
                {[10, 15, 20, 30, 45, 60].map((n) => (
                  <option key={n} value={n}>
                    {m.minutes(n)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Segmented label={m.shareA} value={vehicle} options={VEHICLES.map((value) => ({ value, label: m.vehicles[value] }))} onChange={setVehicle} />
        </Card>

        <Card className="space-y-4 p-4">
          <h2 className="text-lg font-bold">{m.aboutYou}</h2>
          <p className="-mt-3 text-sm text-ink-soft">{m.aboutNote}</p>
          <Segmented label={m.age} value={ageBand} options={AGE_BANDS} onChange={setAgeBand} />
          <Segmented label={m.gender} value={gender} options={GENDERS.map((value) => ({ value, label: m.genders[value] }))} onChange={setGender} />
          <Toggle
            label={gender === "woman" ? m.womenOnly : m.sameGender}
            hint={m.genderHint}
            checked={sameGenderOnly}
            onChange={setSameGenderOnly}
          />
          <fieldset>
            <legend className={fieldLabel}>{m.interests}</legend>
            <div className="flex flex-wrap gap-1.5">
              {INTERESTS.map((i) => {
                const on = interests.includes(i);
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleInterest(i)}
                    className={`rounded-full border px-3 py-1 text-sm font-medium capitalize transition-colors ${on ? "border-metro bg-metro text-paper" : "border-line bg-card text-ink-soft hover:border-metro hover:text-metro"}`}
                  >
                    {m.interestNames[i] ?? i}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className={fieldLabel}>{m.dailyBudget}</span>
              <input type="number" inputMode="numeric" min={0} step={100} className={inputCls} value={budget} onChange={(e) => setBudget(e.target.value)} placeholder={m.optional} />
            </label>
            <label className="block">
              <span className={fieldLabel}>{m.style}</span>
              <select className={`${inputCls} capitalize`} value={style} onChange={(e) => setStyle(e.target.value as TravelStyle | "")}>
                <option value="">{m.noPreference}</option>
                {STYLES.map((s) => (
                  <option key={s} value={s}>
                    {m.styles[s] ?? s}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Card>

        <div className="md:col-span-2">
          <Button type="submit" size="lg" disabled={loading} className="w-full sm:w-auto">
            {loading ? <Spinner /> : null}
            {m.find}
          </Button>
        </div>
        </form>
      </RequestBar>

      {error ? <ErrorState title={m.error} message={error} onRetry={() => find(false)} /> : null}
      {loading && !res ? (
        <div className="space-y-3">
          <TravelLoader vehicle="auto" />
          <SkeletonStack rows={3} label={m.finding} />
        </div>
      ) : null}

      {res && data ? (
        <div className="space-y-4">
          {split ? (
            <>
              <section
                className={`rounded-[22px] border-2 p-4 shadow-[var(--lift-soft)] sm:p-5 ${cheaper && !stale ? "border-leaf bg-leaf-soft" : "border-[var(--line-soft)] bg-card"}`}
                aria-labelledby="split-heading"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm text-ink-soft">{t.common.at(nameOf(data.from), nameOf(data.to), data.at)}</p>
                    <h2 id="split-heading" ref={resultsRef} tabIndex={-1} className="mt-1 scroll-mt-24 text-lg font-bold outline-none">
                      {k.splitHeading(split.riders)} · {t.modes[split.vehicle]}
                    </h2>
                  </div>
                  {/* Visual seat-fill diagram: cab 4 seats, auto 3 seats */}
                  <div className="flex items-center gap-1.5" aria-label={t.redesign.seatsFilled(1 + seatedCompanions.length, totalSeats)}>
                    <span className="grid h-8 w-8 place-items-center rounded-full border-2 border-ink bg-auto font-display text-[11px] font-extrabold text-on-auto" title={t.redesign.you}>
                      {t.redesign.you}
                    </span>
                    {Array.from({ length: Math.max(0, totalSeats - 1) }).map((_, i) => {
                      const rider = seatedCompanions[i];
                      return rider ? (
                        <span
                          key={rider.profileId}
                          className="sj-pop grid h-8 w-8 place-items-center rounded-full border-2 border-metro bg-metro-soft font-display text-xs font-extrabold text-metro"
                          title={rider.firstName}
                        >
                          {rider.firstName.charAt(0)}
                        </span>
                      ) : (
                        <span
                          key={`open-${i}`}
                          className="grid h-8 w-8 place-items-center rounded-full border-2 border-dashed border-line bg-paper text-[10px] font-semibold text-ink-soft"
                          title={t.redesign.openSeat}
                        >
                          +
                        </span>
                      );
                    })}
                  </div>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-2xl bg-card/80 px-3 py-2">
                    <dt className="text-xs text-ink-soft">{k.soloFare}</dt>
                    <dd className="font-display text-xl font-extrabold">{formatInr(split.bestSoloInr)}</dd>
                    <dd className="text-xs text-ink-soft">{split.bestSoloOptionLabel}</dd>
                  </div>
                  <div className="rounded-2xl bg-card/80 px-3 py-2">
                    <dt className="text-xs text-ink-soft">{k.sharedFare}</dt>
                    <dd className="font-display text-xl font-extrabold">{formatInrRange(split.totalFareMinInr, split.totalFareMaxInr)}</dd>
                    <dd className="text-xs text-ink-soft">{m.fare(t.modes[split.vehicle], split.riders)}</dd>
                  </div>
                  <div className="rounded-2xl border-2 border-ink bg-card px-3 py-2 shadow-[var(--lift-press)]">
                    <dt className="text-xs text-ink-soft">{k.yourShare}</dt>
                    <dd className="font-display text-xl font-extrabold sm:text-2xl">
                      <FareMeter text={yourShare} />
                      <span className="ml-1 text-sm font-semibold text-ink-soft">{m.each}</span>
                    </dd>
                  </div>
                  <div className="rounded-2xl bg-card/80 px-3 py-2">
                    <dt className="text-xs text-ink-soft">{k.saving}</dt>
                    <dd className={`font-display text-xl font-extrabold ${saving ? "text-leaf" : "text-ink-soft"}`}>
                      {saving ? formatInrRange(saving.minInr, saving.maxInr) : split.perHeadMinInr < split.bestSoloInr ? k.maybeSaving : k.noSaving}
                    </dd>
                    <dd className="text-xs text-ink-soft">{compareToSolo(split, m)}</dd>
                  </div>
                </dl>
                <p className="mt-2 text-xs text-ink-soft">
                  <span className="rounded bg-auto/40 px-1 text-ink" title={t.common.estTitle}>{t.common.est}</span> {k.fromMatcher}
                </p>
                {stale ? <p role="status" className="mt-2 rounded-xl bg-signal-soft px-3 py-2 text-sm text-signal">{k.staleSplit(split.riders)}</p> : null}
              </section>

              <div role="status">
                <h2 className="text-xl font-extrabold">
                  {m.onRoute(companions.length)}
                </h2>
                {fitNote ? <p className="text-sm text-ink-soft">{fitNote}</p> : null}
              </div>
              <ul className="grid auto-rows-fr gap-3 md:grid-cols-3">
                {companions.map((c) => (
                  <CompanionCard
                    key={c.profileId}
                    c={c}
                    meetingPoint={meetingPoint}
                    shareLine={inSplit.has(c.profileId) && !stale ? k.cardShare(split.riders, yourShare) : null}
                    onShare={share}
                    onBlock={() => block(c.profileId)}
                  />
                ))}
              </ul>
            </>
          ) : (
            <Card className="p-5 text-center">
              <p role="status" className="font-semibold">{m.nobody(windowMinutes)}</p>
              <p className="mt-1 text-sm text-ink-soft">{m.nobodyHint}</p>
              <p className="mt-1 text-sm text-ink-soft">{k.nobodyNote}</p>
            </Card>
          )}

          {shareNote ? (
            <p role="status" className="rounded-xl bg-metro-soft px-3 py-2 text-sm text-metro">
              {shareNote}
            </p>
          ) : null}

          <div className="rounded-[18px] border border-line bg-card px-4 py-3 text-sm leading-relaxed text-ink-soft">
            <p className="font-semibold text-ink">{m.before}</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {m.rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}
