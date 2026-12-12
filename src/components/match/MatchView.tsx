"use client";

import { useEffect, useRef, useState } from "react";
import type { AgeBand, Gender, MatchRequestInput, MatchResponse, TravelStyle, Vehicle } from "@/lib/schemas";
import { errorMessage, isAbort, postJson } from "../api";
import { useLandmarks } from "../landmarks";
import { fieldLabel, inputCls, LegPicker, Segmented, Toggle } from "../LegPicker";
import { Badge, Button, Card, ErrorState, SkeletonStack, Spinner } from "../ui";
import { formatInr, formatInrRange } from "../format";
import { CompanionCard } from "./CompanionCard";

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

export function MatchView({ initial }: { initial: { from: string; to: string; at: string } }) {
  const { landmarks, nameOf, byId } = useLandmarks();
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

  async function find() {
    if (from === to) {
      setError("Pick two different places.");
      setLoading(false);
      return;
    }
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setLoading(true);
    setError(null);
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
      setData({ res, from, to, at });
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
    const t = setTimeout(() => void find(), 0);
    return () => {
      clearTimeout(t);
      ctrl.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const res = data?.res;
  const companions = res?.companions.filter((c) => !blocked.has(c.profileId)).slice(0, 3) ?? [];
  const fromL = data ? byId(data.from) : undefined;
  const meetingPoint = fromL?.publicPickup
    ? `the official pickup point at ${fromL.name}`
    : data
        ? `a busy, well-lit public spot at ${nameOf(data.from)} — a metro entrance, mall gate or official pickup bay`
        : "";

  async function share() {
    if (!data || !res) return;
    const s = res.split;
    const text = `My trip: ${nameOf(data.from)} → ${nameOf(data.to)}, leaving ${data.at}. Sharing a ${s.vehicle} with ${s.riders - 1} other student${s.riders - 1 === 1 ? "" : "s"} via SmartJourney AI (~${formatInrRange(s.perHeadMinInr, s.perHeadMaxInr)} each). Meeting at ${meetingPoint}.`;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: "My trip", text });
        setShareNote("Shared.");
      } else {
        await navigator.clipboard.writeText(text);
        setShareNote("Trip details copied — paste them to a friend or family member.");
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(text);
        setShareNote("Trip details copied — paste them to a friend or family member.");
      } catch {
        setShareNote(text);
      }
    }
  }

  const toggleInterest = (i: string) => setInterests((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : cur.length >= 10 ? cur : [...cur, i]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl font-extrabold sm:text-5xl">Match</h1>
          <p className="mt-2 max-w-xl text-ink-soft">Find students on the same route around the same time and split an auto or cab.</p>
        </div>
        <Badge tone="auto" className="text-sm">
          Demo data — fictional profiles
        </Badge>
      </div>

      <form
        className="grid gap-4 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          void find();
        }}
      >
        <Card className="space-y-4 p-4">
          <h2 className="text-lg font-bold">Your ride</h2>
          <LegPicker from={from} to={to} onFrom={setFrom} onTo={setTo} landmarks={landmarks} />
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
          <p className="-mt-3 text-sm text-ink-soft">Used only to rank matches. Others see your first name and college, nothing else.</p>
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
                    className={`rounded-full border px-3 py-1 text-sm font-medium capitalize transition-colors ${on ? "border-metro bg-metro text-white" : "border-line bg-card text-ink-soft hover:border-metro hover:text-metro"}`}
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
            Find ride partners
          </Button>
        </div>
      </form>

      {error ? <ErrorState title="Couldn't find matches" message={error} onRetry={find} /> : null}
      {loading && !res ? <SkeletonStack rows={3} label="Finding ride partners" /> : null}

      {res && data ? (
        <div className={`space-y-4 ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          <section className={`rounded-[22px] border-2 p-4 sm:p-5 ${res.split.cheaperThanSolo ? "border-leaf bg-leaf-soft" : "border-line bg-card"}`} aria-labelledby="split-heading">
            <p className="text-sm text-ink-soft">
              {nameOf(data.from)} → {nameOf(data.to)} at {data.at}
            </p>
            <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="split-heading" className="text-lg font-bold">
                  Split a {res.split.vehicle} {res.split.riders} ways
                </h2>
                <p className="font-display text-4xl font-extrabold leading-tight">
                  {formatInrRange(res.split.perHeadMinInr, res.split.perHeadMaxInr)}
                  <span className="text-lg font-semibold text-ink-soft"> each</span>
                </p>
                <p className="text-sm text-ink-soft">
                  Total fare {formatInrRange(res.split.totalFareMinInr, res.split.totalFareMaxInr)} <span className="rounded bg-auto/40 px-1 text-ink">~₹ est.</span>
                </p>
              </div>
              <div className="rounded-2xl bg-card/80 px-3 py-2 text-sm">
                <p className="text-ink-soft">Best solo option</p>
                <p className="font-semibold">
                  {res.split.bestSoloOptionLabel}: {formatInr(res.split.bestSoloInr)}
                </p>
                <p className={`mt-0.5 font-semibold ${res.split.cheaperThanSolo ? "text-leaf" : "text-ink-soft"}`}>
                  {res.split.cheaperThanSolo ? "Splitting is cheaper" : "Going solo is cheaper here"}
                </p>
              </div>
            </div>
          </section>

          {companions.length > 0 ? (
            <>
              <h2 className="text-xl font-extrabold">
                {companions.length} {companions.length === 1 ? "student" : "students"} on your route
              </h2>
              <ul className="grid gap-3 md:grid-cols-3">
                {companions.map((c) => (
                  <CompanionCard key={c.profileId} c={c} meetingPoint={meetingPoint} onShare={share} onBlock={() => setBlocked((b) => new Set(b).add(c.profileId))} />
                ))}
              </ul>
            </>
          ) : (
            <Card className="p-5 text-center">
              <p className="font-semibold">No one on this route within ±{windowMinutes} min yet.</p>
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
              <li>Phone numbers stay hidden; contact is shared only if both of you accept.</li>
              <li>Profiles are not ID-checked. Share your trip with someone you trust and use your own judgement.</li>
              <li>These profiles are demo data — fictional people.</li>
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}
