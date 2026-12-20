"use client";

import { useEffect, useRef, useState } from "react";
import { CAPACITY } from "@/features/matcher/split";
import type { AgeBand, Gender, MatchRequestInput, MatchResponse, Split, TravelStyle, Vehicle } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import type { Messages } from "@/i18n/messages";
import { errorMessage, isAbort, postJson } from "../api";
import { useLandmarks } from "../landmarks";
import { fieldLabel, inputCls, LegPicker, Segmented, Toggle } from "../LegPicker";
import { Badge, Button, Card, ErrorState, SkeletonStack, Spinner } from "../ui";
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
  const ctrl = useRef<AbortController | null>(null);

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

  async function find() {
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
      if (!c.signal.aborted) setData({ res, from, to, at });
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
    const t = setTimeout(() => void find(), 0);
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl font-extrabold sm:text-5xl">{m.title}</h1>
          <p className="mt-2 max-w-2xl text-ink-soft">{m.lede}</p>
        </div>
        <Badge tone="auto" className="text-sm">
          {m.demo}
        </Badge>
      </div>

      <section aria-labelledby="match-scope" className="rounded-[20px] border border-auto-deep/35 bg-auto/15 px-4 py-3 text-sm leading-relaxed">
        <h2 id="match-scope" className="font-bold text-ink">{k.scopeTitle}</h2>
        <p className="mt-0.5 text-ink-soft">{k.scopeBody}</p>
        <p className="mt-0.5 font-semibold text-ink">{k.noContact}</p>
      </section>

      <form
        className="grid gap-4 md:grid-cols-2"
        onChange={clearResults}
        onSubmit={(e) => {
          e.preventDefault();
          void find();
        }}
      >
        <Card className="space-y-4 rounded-[20px] p-4 sm:p-5">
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

        <Card className="space-y-4 rounded-[20px] p-4 sm:p-5">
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

      {error ? <ErrorState title={m.error} message={error} onRetry={find} /> : null}
      {loading && !res ? <SkeletonStack rows={3} label={m.finding} /> : null}

      {res && data ? (
        <div className="space-y-5">
          {split ? (
            <>
              <section
                className={`rounded-[20px] border-2 p-4 sm:p-5 ${cheaper && !stale ? "border-leaf bg-leaf-soft/80" : "border-line bg-card"}`}
                aria-labelledby="split-heading"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-metro">
                      {t.common.at(nameOf(data.from), nameOf(data.to), data.at)}
                    </p>
                    <h2 id="split-heading" className="mt-0.5 text-xl font-extrabold text-ink">
                      {k.splitHeading(split.riders)} · {t.modes[split.vehicle]}
                    </h2>
                  </div>
                  <Badge tone={cheaper && !stale ? "leaf" : "neutral"} className="max-w-full whitespace-normal! rounded-2xl text-left">{compareToSolo(split, m)}</Badge>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-xl border border-line/70 bg-card/90 px-3 py-2.5">
                    <dt className="text-xs font-medium text-ink-soft">{k.soloFare}</dt>
                    <dd className="mt-0.5 font-display text-xl font-extrabold tabular-nums text-ink">{formatInr(split.bestSoloInr)}</dd>
                    <dd className="text-xs text-ink-soft">{split.bestSoloOptionLabel}</dd>
                  </div>
                  <div className="rounded-xl border border-line/70 bg-card/90 px-3 py-2.5">
                    <dt className="text-xs font-medium text-ink-soft">{k.sharedFare}</dt>
                    <dd className="mt-0.5 font-display text-xl font-extrabold tabular-nums text-ink">{formatInrRange(split.totalFareMinInr, split.totalFareMaxInr)}</dd>
                    <dd className="text-xs text-ink-soft">{m.fare(t.modes[split.vehicle], split.riders)}</dd>
                  </div>
                  <div className="rounded-xl border-2 border-ink bg-card px-3 py-2.5">
                    <dt className="text-xs font-semibold text-ink-soft">{k.yourShare}</dt>
                    <dd className="mt-0.5 font-display text-xl font-extrabold tabular-nums text-ink sm:text-2xl">
                      {yourShare}
                      <span className="text-sm font-semibold text-ink-soft">{m.each}</span>
                    </dd>
                  </div>
                  <div className="rounded-xl border border-line/70 bg-card/90 px-3 py-2.5">
                    <dt className="text-xs font-medium text-ink-soft">{k.saving}</dt>
                    <dd className={`mt-0.5 font-display text-xl font-extrabold tabular-nums ${saving ? "text-leaf" : "text-ink-soft"}`}>
                      {saving ? formatInrRange(saving.minInr, saving.maxInr) : split.perHeadMinInr < split.bestSoloInr ? k.maybeSaving : k.noSaving}
                    </dd>
                    <dd className="text-xs text-ink-soft">{compareToSolo(split, m)}</dd>
                  </div>
                </dl>

                <p className="mt-3 text-xs text-ink-soft">
                  <span className="rounded bg-auto/40 px-1.5 py-0.5 font-semibold text-ink" title={t.common.estTitle}>{t.common.est}</span> {k.fromMatcher}
                </p>
                {stale ? <p role="status" className="mt-2 rounded-xl bg-signal-soft px-3 py-2 text-sm text-signal">{k.staleSplit(split.riders)}</p> : null}
              </section>

              <div role="status" className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xl font-extrabold text-ink">
                  {m.onRoute(companions.length)}
                </h2>
                {fitNote ? <p className="text-sm text-ink-soft">{fitNote}</p> : null}
              </div>

              <ul className="grid auto-rows-fr gap-3.5 md:grid-cols-3">
                {companions.map((c) => (
                  <CompanionCard
                    key={c.profileId}
                    c={c}
                    meetingPoint={meetingPoint}
                    shareLine={inSplit.has(c.profileId) && !stale ? k.cardShare(split.riders, yourShare) : null}
                    soloInr={split.bestSoloInr}
                    onShare={share}
                    onBlock={() => block(c.profileId)}
                  />
                ))}
              </ul>
            </>
          ) : (
            <Card className="rounded-[20px] p-5 text-center">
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

          <div className="rounded-[20px] border border-line bg-card px-4 py-3.5 text-sm leading-relaxed text-ink-soft">
            <p className="font-bold text-ink">{m.before}</p>
            <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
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
