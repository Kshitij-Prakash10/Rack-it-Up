"use client";

import { useEffect, useRef, useState } from "react";
import { CAPACITY, computeSplit } from "@/features/matcher/split";
import type { AgeBand, Gender, MatchRequestInput, MatchResponse, Split, TravelStyle, Vehicle } from "@/lib/schemas";
import { errorMessage, isAbort, postJson } from "../api";
import { useLandmarks } from "../landmarks";
import { fieldLabel, inputCls, LegPicker, Segmented, Toggle } from "../LegPicker";
import { Badge, Button, Card, ErrorState, SkeletonStack, Spinner } from "../ui";
import { formatInr, formatInrRange } from "../format";
import { CompanionCard } from "./CompanionCard";
import { usePreferences } from "@/components/site/PreferencesProvider";

const INTERESTS = ["food", "history", "culture", "nature", "shopping", "nightlife", "spiritual", "music", "tech", "photography"];
const AGE_BANDS: ReadonlyArray<{ value: AgeBand; label: string }> = [
  { value: "18-21", label: "18–21" },
  { value: "22-25", label: "22–25" },
  { value: "26-30", label: "26–30" },
  { value: "31+", label: "31+" },
];
const GENDERS: ReadonlyArray<{ value: Gender; label: string }> = [
  { value: "woman", label: "Woman" },
  { value: "man", label: "Man" },
  { value: "nonbinary", label: "Non-binary" },
];
const VEHICLES: ReadonlyArray<{ value: Vehicle; label: string }> = [
  { value: "cab", label: "🚕 Cab" },
  { value: "auto", label: "🛺 Auto" },
];
const STYLES: TravelStyle[] = ["budget", "explorer", "relaxed", "foodie", "culture"];

function compareToSolo({ perHeadMinInr, perHeadMaxInr, bestSoloInr }: Split) {
  if (perHeadMaxInr < bestSoloInr) return "Splitting costs less across the estimated range.";
  if (perHeadMinInr > bestSoloInr) return "The solo estimate is lower.";
  if (perHeadMinInr === perHeadMaxInr) return "Both estimates are equal.";
  return "The range includes the solo estimate. Savings depend on the final fare.";
}

export function MatchView({ initial }: { initial: { from: string; to: string; at: string } }) {
  const { landmarks, nameOf, byId } = useLandmarks();
  const { t } = usePreferences();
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
      setError("Pick two different places.");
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
  const split = res && companions.length > 0
    ? computeSplit({
        vehicle: res.split.vehicle,
        companions: companions.length,
        fareMinInr: res.split.totalFareMinInr,
        fareMaxInr: res.split.totalFareMaxInr,
        bestSoloOptionLabel: res.split.bestSoloOptionLabel,
        bestSoloInr: res.split.bestSoloInr,
      })
    : null;
  const cheaper = split && split.perHeadMaxInr < split.bestSoloInr;
  // The split seats you plus as many top companions as the vehicle holds.
  const seatsForOthers = split ? split.riders - 1 : 0;
  const fitNote = split && companions.length > seatsForOthers
    ? `Top ${seatsForOthers} fit ${split.vehicle === "auto" ? "an auto" : "a cab"} with you (${CAPACITY[split.vehicle]} seats), so the split is for ${split.riders} riders.`
    : null;
  const fromL = data ? byId(data.from) : undefined;
  const meetingPoint = fromL?.publicPickup
    ? `the official pickup point at ${fromL.name}`
    : data
        ? `a busy, well-lit public spot at ${nameOf(data.from)} — a metro entrance, mall gate or official pickup bay`
        : "";

  async function share() {
    if (!data || !split) return;
    clearShare();
    const version = shareVersion.current;
    const fare = formatInrRange(split.perHeadMinInr, split.perHeadMaxInr);
    const text = `SmartJourney AI demo estimate with fictional profiles. ${nameOf(data.from)} → ${nameOf(data.to)} at ${data.at}. If ${split.riders} riders split the ${split.vehicle} fare, each would pay about ${fare}.`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Demo fare estimate", text });
        if (version === shareVersion.current) setShareNote("Demo estimate shared.");
        return;
      } catch (e) {
        if (version !== shareVersion.current || isAbort(e)) return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      if (version === shareVersion.current) setShareNote("Demo estimate copied.");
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
          <h1 className="text-4xl font-extrabold sm:text-5xl">{t("match")}</h1>
          <p className="mt-2 max-w-xl text-ink-soft">{t("matchDescription")}</p>
        </div>
        <Badge tone="auto" className="text-sm">
          Demo data — fictional profiles
        </Badge>
      </div>

      <form
        className="grid gap-4 md:grid-cols-2"
        onChange={clearResults}
        onSubmit={(e) => {
          e.preventDefault();
          void find();
        }}
      >
        <Card className="space-y-4 p-4">
          <h2 className="text-lg font-bold">Your ride</h2>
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
              <span className={fieldLabel}>Leave at</span>
              <input type="time" className={inputCls} value={at} required onChange={(e) => setAt(e.target.value)} />
            </label>
            <label className="block">
              <span className={fieldLabel}>Within ± minutes</span>
              <select className={inputCls} value={windowMinutes} onChange={(e) => setWindowMinutes(Number(e.target.value))}>
                {[10, 15, 20, 30, 45, 60].map((n) => (
                  <option key={n} value={n}>
                    {n} min
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Segmented label="Share a" value={vehicle} options={VEHICLES} onChange={setVehicle} />
        </Card>

        <Card className="space-y-4 p-4">
          <h2 className="text-lg font-bold">About you</h2>
          <p className="-mt-3 text-sm text-ink-soft">Used only to rank matches. In the real app, others would see only your first name and college.</p>
          <Segmented label="Age" value={ageBand} options={AGE_BANDS} onChange={setAgeBand} />
          <Segmented label="Gender" value={gender} options={GENDERS} onChange={setGender} />
          <Toggle
            label={gender === "woman" ? "Women only" : "Same gender only"}
            hint="Only show people of your gender who also opted in"
            checked={sameGenderOnly}
            onChange={setSameGenderOnly}
          />
          <fieldset>
            <legend className={fieldLabel}>Interests</legend>
            <div className="flex flex-wrap gap-1.5">
              {INTERESTS.map((i) => {
                const on = interests.includes(i);
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleInterest(i)}
                    className={`rounded-full border px-3 py-1 text-sm font-medium capitalize transition-colors ${on ? "border-brand bg-brand text-white" : "border-line bg-card text-ink-soft hover:border-metro hover:text-metro"}`}
                  >
                    {i}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className={fieldLabel}>Daily budget ₹</span>
              <input type="number" inputMode="numeric" min={0} step={100} className={inputCls} value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Optional" />
            </label>
            <label className="block">
              <span className={fieldLabel}>Travel style</span>
              <select className={`${inputCls} capitalize`} value={style} onChange={(e) => setStyle(e.target.value as TravelStyle | "")}>
                <option value="">No preference</option>
                {STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Card>

        <div className="md:col-span-2">
          <Button type="submit" size="lg" disabled={loading} className="w-full sm:w-auto">
            {loading ? <Spinner /> : null}
            {t("findCompanions")}
          </Button>
        </div>
      </form>

      {error ? <ErrorState title="Couldn't find matches" message={error} onRetry={find} /> : null}
      {loading && !res ? <SkeletonStack rows={3} label="Finding ride partners" /> : null}

      {res && data ? (
        <div className="space-y-4">
          {split ? (
            <>
              <section className={`rounded-[22px] border-2 p-4 sm:p-5 ${cheaper ? "border-leaf bg-leaf-soft" : "border-line bg-card"}`} aria-labelledby="split-heading">
                <p className="text-sm text-ink-soft">
                  {nameOf(data.from)} → {nameOf(data.to)} at {data.at}
                </p>
                <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 id="split-heading" className="text-lg font-bold">
                      Estimated {split.vehicle} fare for {split.riders} riders
                    </h2>
                    <p className="font-display text-4xl font-extrabold leading-tight">
                      {formatInrRange(split.perHeadMinInr, split.perHeadMaxInr)}
                      <span className="text-lg font-semibold text-ink-soft"> each</span>
                    </p>
                    <p className="text-sm text-ink-soft">
                      Total fare {formatInrRange(split.totalFareMinInr, split.totalFareMaxInr)} <span className="rounded bg-auto/40 px-1 text-ink">~₹ est.</span>
                    </p>
                  </div>
                  <div className="rounded-2xl bg-card/80 px-3 py-2 text-sm">
                    <p className="text-ink-soft">Solo estimate</p>
                    <p className="font-semibold">
                      {split.bestSoloOptionLabel}: {formatInr(split.bestSoloInr)}
                    </p>
                    <p className={`mt-0.5 font-semibold ${cheaper ? "text-leaf" : "text-ink-soft"}`}>
                      {compareToSolo(split)}
                    </p>
                  </div>
                </div>
              </section>

              <div role="status">
                <h2 className="text-xl font-extrabold">
                  {companions.length} {companions.length === 1 ? "student" : "students"} on your route
                </h2>
                {fitNote ? <p className="text-sm text-ink-soft">{fitNote}</p> : null}
              </div>
              <ul className="grid gap-3 md:grid-cols-3">
                {companions.map((c) => (
                  <CompanionCard key={c.profileId} c={c} meetingPoint={meetingPoint} onShare={share} onBlock={() => block(c.profileId)} />
                ))}
              </ul>
            </>
          ) : (
            <Card className="p-5 text-center">
              <p role="status" className="font-semibold">No available demo profiles on this route within ±{windowMinutes} min.</p>
              <p className="mt-1 text-sm text-ink-soft">Widen the time window, try a nearby landmark, or turn off the same-gender filter.</p>
            </Card>
          )}

          {shareNote ? (
            <p role="status" className="rounded-xl bg-metro-soft px-3 py-2 text-sm text-metro">
              {shareNote}
            </p>
          ) : null}

          <div className="rounded-[18px] border border-line bg-card px-4 py-3 text-sm leading-relaxed text-ink-soft">
            <p className="font-semibold text-ink">Before you share a ride</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              <li>Meet only at public pickup points, never at a home or hostel room.</li>
              <li>Demo requests stay on this screen. Contact details stay hidden.</li>
              <li>Profiles are not ID-checked. Share your trip with someone you trust and use your own judgement.</li>
              <li>These profiles are demo data — fictional people.</li>
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}
