"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Constraints, Itinerary, ItineraryItem, ParseResponse, PlanResponse, RebudgetResponse, Source } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { ApiClientError, errorMessage, isAbort, postJson } from "../api";
import { formatCo2, formatInr, prettifyId } from "../format";
import { useLandmarks } from "../landmarks";
import { TripMap } from "../map/TripMap";
import { TravelScene } from "../travel/TravelScene";
import { PromptBox } from "../PromptBox";
import { planShareText, whatsappUrl } from "../share";
import { TravelLoader } from "../travel/TravelLoader";
import { Badge, Button, Card, ErrorState, OfflineBadge, Skeleton, SkeletonStack, Spinner } from "../ui";
import { ConstraintChips } from "./ConstraintChips";
import { CoverageNotice, readCoverage, type CoverageDetails } from "./CoverageNotice";
import { ItineraryView } from "./Itinerary";
import { BudgetSlider, Co2Badge, DiffBanner, TotalsCard } from "./PlanSummary";
import { budgetSliderRange } from "./budget";
import { PlanProgress } from "./progress/PlanProgress";
import { SaveTrip } from "./SaveTrip";
import { SavingsCard } from "./SavingsCard";
import { planLink, type SharedTrip } from "./shareLink";
import { requestRescue, TripRescue, type RescueReplay } from "./TripRescue";
import type { RescueResult } from "@/features/planner/rescueContract";
import { rescueMessages } from "./rescueMessages";
import { EDIT_COPY } from "./editCopy";
import { isVagueRequest, VAGUE_COPY } from "./vague";

type Phase = "idle" | "parsing" | "planning" | "rebudgeting" | "rescuing";
type Stage = "parse" | "plan" | "rebudget";

/** One displayed plan and the budget it answers. `sliderValue` is the slider position that produced it. */
interface ShownPlan {
  plan: PlanResponse;
  /** Exact budget the user asked for; null when the original request had none. */
  budget: number | null;
  sliderValue: number;
  sliderBase?: number;
}

export function PlanView({ initialQuery, shared }: { initialQuery: string; shared?: SharedTrip }) {
  const { nameOf } = useLandmarks();
  const { locale, t } = useI18n();
  const rescueText = rescueMessages(locale);
  const editText = EDIT_COPY[locale];
  const [phase, setPhase] = useState<Phase>(initialQuery ? "parsing" : "idle");
  const [error, setError] = useState<{ stage: Stage; message: string; budget?: number; coverage?: CoverageDetails | null } | null>(null);
  const [parseSource, setParseSource] = useState<Source | null>(null);
  const [vague, setVague] = useState(false);
  const [constraints, setConstraints] = useState<Constraints | null>(null);
  const [planned, setPlanned] = useState<Constraints | null>(null);
  // Snapshot of the plan as first built (never mutated by rebudgets) and the plan on screen.
  const [original, setOriginalState] = useState<ShownPlan | null>(null);
  const [current, setCurrentState] = useState<ShownPlan | null>(null);
  const [slider, setSlider] = useState<number>(0);
  // The last rebudget result vs the original plan, and whether its summary is showing.
  const [diff, setDiff] = useState<{ result: RebudgetResponse; budget: number } | null>(null);
  const [showDiff, setShowDiff] = useState(false);
  const [rescue, setRescue] = useState<{
    base: ShownPlan;
    before: ShownPlan;
    details: RescueReplay;
    diff: typeof diff;
    showDiff: boolean;
  } | null>(null);
  const [rescueNote, setRescueNote] = useState<"share" | "replay" | null>(null);
  // Stops removed by hand: each entry can be undone, newest first.
  const [edits, setEdits] = useState<Array<{ title: string; base: ShownPlan; before: ShownPlan; beforeTotal: number; beforeCo2: number }>>([]);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [editError, setEditError] = useState(false);

  const ctrl = useRef<AbortController | null>(null);
  const seq = useRef(0); // bumps on every new request; late responses with an old id are ignored
  const lastRun = useRef<{ text: string; shared?: SharedTrip }>({ text: initialQuery, shared });
  const [shownQuery, setShownQuery] = useState(initialQuery);
  // Mirrors so callbacks fired later (debounced keyboard commits) never read stale state.
  const originalRef = useRef<ShownPlan | null>(null);
  const currentRef = useRef<ShownPlan | null>(null);
  const plannedRef = useRef<Constraints | null>(null);

  const setOriginal = (v: ShownPlan | null) => {
    originalRef.current = v;
    setOriginalState(v);
  };
  const setCurrent = (v: ShownPlan | null) => {
    currentRef.current = v;
    setCurrentState(v);
  };

  /** Start a new request: cancel the previous one and return its id + signal. */
  const begin = () => {
    ctrl.current?.abort();
    ctrl.current = new AbortController();
    seq.current += 1;
    return { id: seq.current, signal: ctrl.current.signal };
  };
  const isStale = (id: number) => id !== seq.current;

  async function buildPlan(c: Constraints, req: { id: number; signal: AbortSignal }) {
    setPhase("planning");
    setError(null);
    try {
      const res = await postJson<PlanResponse>("/api/plan", { constraints: c }, { signal: req.signal, timeoutMs: 60_000 });
      if (isStale(req.id)) return;
      const requestedBudget = c.budgetInr ?? res.itinerary.budgetInr;
      const budget = requestedBudget !== null && requestedBudget > 0 ? requestedBudget : null;
      const sliderValue = budget === null ? 0 : budgetSliderRange(budget).initialValue;
      const view: ShownPlan = { plan: res, budget, sliderValue };
      setRescue(null);
      setRescueNote(null);
      setEdits([]);
      setEditError(false);
      setOriginal(view);
      setCurrent(view);
      setPlanned(c);
      plannedRef.current = c;
      setSlider(sliderValue);
      setDiff(null);
      setShowDiff(false);
      setPhase("idle");
    } catch (e) {
      if (isAbort(e) || isStale(req.id)) return;
      setError({ stage: "plan", message: errorMessage(e) });
      setPhase("idle");
    }
  }

  /** `from` holds the details of a shared link; a prompt typed here has none. */
  async function run(text: string, from?: SharedTrip) {
    lastRun.current = { text, shared: from };
    setShownQuery(text);
    const req = begin();
    // A new query starts from nothing, so a failed parse can't rebuild the previous trip.
    setPhase("parsing");
    setError(null);
    setRescue(null);
    setRescueNote(null);
    setEdits([]);
    setEditError(false);
    setConstraints(null);
    setPlanned(null);
    plannedRef.current = null;
    setParseSource(null);
    setVague(false);
    setOriginal(null);
    setCurrent(null);
    setDiff(null);
    setShowDiff(false);
    try {
      const res = await postJson<ParseResponse>("/api/parse", { text, city: null }, { signal: req.signal });
      if (isStale(req.id)) return;
      const c = { ...res.constraints, ...from?.edits };
      setConstraints(c);
      setParseSource(res.source);
      setVague(!from?.edits && isVagueRequest(text, res.constraints));
      await buildPlan(c, req);
      if (isStale(req.id) || !currentRef.current) return;
      if (from?.rescue) {
        const previousBudget = from.rescue.startingBudget;
        if (previousBudget !== null) await openAtBudget(previousBudget);
        if (previousBudget !== null && currentRef.current?.sliderValue !== previousBudget) {
          setRescueNote("replay");
          return;
        }
        const view = currentRef.current;
        const expected = from.rescue.landmarkIds;
        const matched = view.plan.itinerary.items.filter((i) => (i.kind === "visit" || i.kind === "food") && i.placeLandmarkId && expected.includes(i.placeLandmarkId));
        if (expected.some((id) => !matched.some((i) => i.placeLandmarkId === id))) {
          setRescueNote("replay");
          return;
        }
        const replay = begin();
        setPhase("rescuing");
        try {
          const revised = await requestRescue(view.plan.itinerary, c, from.rescue.change, matched.map((i) => i.id), replay.signal);
          if (isStale(replay.id)) return;
          if (revised.status === "ready") {
            commitRescue(revised, from.rescue);
            if (from.newBudget !== null) await openAtBudget(from.newBudget);
          } else {
            setRescueNote("replay");
          }
        } catch (err) {
          if (isAbort(err) || isStale(replay.id)) return;
          setRescueNote("replay");
        }
        if (!replay.signal.aborted) setPhase("idle");
      } else if (from?.newBudget != null) {
        await openAtBudget(from.newBudget);
      }
    } catch (e) {
      if (isAbort(e) || isStale(req.id)) return;
      const coverage = e instanceof ApiClientError && e.code === "city_not_covered" ? readCoverage(e.details) : null;
      setError({ stage: "parse", message: errorMessage(e), coverage });
      setPhase("idle");
    }
  }

  /** Move the slider to a shared budget, if it is a position this plan's slider has. */
  async function openAtBudget(value: number) {
    const base = originalRef.current?.sliderBase ?? originalRef.current?.budget;
    if (base == null) return;
    const { min, max, step } = budgetSliderRange(base);
    if (value < min || value > max || (value - min) % step !== 0) return;
    setSlider(value);
    await applyBudget(value);
  }

  async function applyBudget(value: number) {
    const orig = originalRef.current;
    const cur = currentRef.current;
    if (!orig || !cur) return;

    // Back to what's already on screen: just cancel anything in flight.
    if (value === cur.sliderValue) {
      begin();
      setSlider(value);
      setPhase((p) => (p === "rebudgeting" ? "idle" : p));
      setError((e) => (e?.stage === "rebudget" ? null : e));
      return;
    }
    // Back to the original budget: restore the snapshot (itinerary, totals, warnings) locally.
    if (value === orig.sliderValue) {
      begin();
      setCurrent(orig);
      setSlider(value);
      setDiff(null);
      setShowDiff(false);
      setError((e) => (e?.stage === "rebudget" ? null : e));
      setPhase("idle");
      return;
    }

    const req = begin();
    setPhase("rebudgeting");
    setError((e) => (e?.stage === "rebudget" ? null : e));
    try {
      // Always rebudget from the original plan so moves are reversible and diffs read "vs your plan".
      const res = await postJson<RebudgetResponse>(
        "/api/plan/rebudget",
        { itinerary: orig.plan.itinerary, newBudgetInr: value, preference: plannedRef.current?.preference ?? "balanced" },
        { signal: req.signal },
      );
      if (isStale(req.id)) return;
      setCurrent({ plan: { itinerary: res.itinerary, source: orig.plan.source }, budget: value, sliderValue: value });
      setSlider(value);
      setDiff({ result: res, budget: value });
      setShowDiff(true);
      setPhase("idle");
    } catch (e) {
      if (isAbort(e) || isStale(req.id)) return;
      // Keep slider and plan in agreement: snap back to the budget the plan on screen answers.
      setSlider(currentRef.current?.sliderValue ?? orig.sliderValue);
      setError({ stage: "rebudget", message: errorMessage(e), budget: value });
      setPhase("idle");
    }
  }

  function commitRescue(revised: Extract<RescueResult, { status: "ready" }>, details: Omit<RescueReplay, "startingBudget">) {
    const base = originalRef.current;
    const before = currentRef.current;
    if (!base || !before) return;
    const startingBudget = before.sliderValue === base.sliderValue ? null : before.sliderValue;
    const view: ShownPlan = { ...before, plan: { ...before.plan, itinerary: revised.itinerary } };
    setRescue({ base, before, details: { ...details, startingBudget }, diff, showDiff });
    setRescueNote(null);
    // Rebudget continues from the rescued itinerary and its original slider range.
    setOriginal({ ...view, sliderBase: base.sliderBase ?? base.budget ?? undefined });
    setCurrent(view);
    setDiff(null);
    setShowDiff(false);
  }

  function restoreBeforeRescue() {
    if (!rescue) return;
    setOriginal(rescue.base);
    setCurrent(rescue.before);
    setSlider(rescue.before.sliderValue);
    setDiff(rescue.diff);
    setShowDiff(rescue.showDiff);
    setRescue(null);
    setRescueNote(null);
  }

  /** Remove a stop: the server rebuilds the rides around it and re-adds every total in code. */
  async function removeStop(item: ItineraryItem) {
    const base = originalRef.current;
    const before = currentRef.current;
    const c = plannedRef.current;
    if (!base || !before || !c || removingId) return;
    setRemovingId(item.id);
    setEditError(false);
    try {
      const res = await postJson<{ itinerary: Itinerary }>("/api/plan/edit", { itinerary: before.plan.itinerary, constraints: c, removeItemId: item.id });
      if (currentRef.current !== before) return;
      const view: ShownPlan = { ...before, plan: { ...before.plan, itinerary: res.itinerary } };
      setEdits((list) => [{ title: item.title, base, before, beforeTotal: before.plan.itinerary.totals.totalInr, beforeCo2: before.plan.itinerary.totals.co2g }, ...list]);
      // The slider continues from the edited plan with its original range, like a rescue.
      setOriginal({ ...view, sliderBase: base.sliderBase ?? base.budget ?? undefined });
      setCurrent(view);
      setDiff(null);
      setShowDiff(false);
    } catch {
      setEditError(true);
    } finally {
      setRemovingId(null);
    }
  }

  function undoEdit() {
    const [last, ...rest] = edits;
    if (!last) return;
    setOriginal(last.base);
    setCurrent(last.before);
    setSlider(last.before.sliderValue);
    setEdits(rest);
    setEditError(false);
  }

  // Auto-run once when arriving with ?q=
  useEffect(() => {
    if (!initialQuery) return;
    // Deferred so state updates happen in a callback, not the effect body.
    const t = setTimeout(() => void run(initialQuery, shared), 0);
    return () => {
      clearTimeout(t);
      ctrl.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const plan = current?.plan ?? null;
  const dirty = useMemo(() => !!constraints && !!planned && JSON.stringify(constraints) !== JSON.stringify(planned), [constraints, planned]);
  // After the budget slider re-plans, the chips show the budget the plan on screen answers.
  const shownConstraints = constraints && !dirty && current?.plan.itinerary.budgetInr != null
    ? { ...constraints, budgetInr: current.plan.itinerary.budgetInr }
    : constraints;
  const changedLegIds = useMemo(() => new Set(showDiff && diff ? diff.result.diff.map((d) => d.legId) : []), [diff, showDiff]);
  const busy = phase !== "idle";
  const offlineParse = parseSource === "fallback" || parseSource === "fixture";

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">{t.ui.planKicker}</p>
          <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">
            {t.plan.title} <span className="text-gradient">{t.ui.planTitleEm}</span>
          </h1>
          <p className="mt-2 max-w-xl text-ink-soft">{t.plan.lede}</p>
        </div>
        <div className="overflow-hidden rounded-2xl border border-line/70 bg-card/85 px-2">
          <TravelScene variant="sky" className="h-11 sm:h-12" />
        </div>
      </div>

      <PromptBox initial={initialQuery} busy={phase === "parsing" || phase === "planning"} onSubmit={(text) => void run(text)} />

      {error?.stage === "parse" && error.coverage ? <CoverageNotice hit={error.coverage} message={error.message} /> : null}
      {error?.stage === "parse" && !error.coverage ? <ErrorState title={t.plan.parseError} message={error.message} onRetry={() => run(lastRun.current.text, lastRun.current.shared)} /> : null}

      {phase === "parsing" || phase === "planning" ? <PlanProgress stage={phase} /> : null}

      {phase === "parsing" ? (
        <div className="flex flex-wrap gap-2" aria-hidden>
          {[80, 110, 96, 130, 90].map((w) => (
            <Skeleton key={w} className="h-8 rounded-full!" style={{ width: w }} />
          ))}
        </div>
      ) : null}

      {constraints && phase !== "parsing" ? (
        <Card className="p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">{t.plan.understood}</h2>
            <div className="flex items-center gap-1.5">
              {offlineParse ? <OfflineBadge source={parseSource} /> : <Badge tone="metro">{t.plan.readByAi}</Badge>}
            </div>
          </div>
          {vague ? <p role="status" className="mb-3 rounded-xl bg-metro-soft px-3 py-2 text-sm text-ink">{VAGUE_COPY[locale]}</p> : null}
          <ConstraintChips value={shownConstraints ?? constraints} onChange={setConstraints} nameOf={nameOf} />
          {dirty || (!plan && phase === "idle") ? (
            <div className="mt-3 flex items-center gap-2">
              <Button
                size="sm"
                disabled={busy}
                onClick={() => {
                  void buildPlan(constraints, begin());
                }}
              >
                {phase === "planning" ? <Spinner /> : null}
                {plan ? t.plan.update : t.plan.build}
              </Button>
              {dirty ? <span className="text-sm text-ink-soft">{t.plan.changed}</span> : null}
            </div>
          ) : null}
        </Card>
      ) : null}

      {error?.stage === "plan" ? (
        <ErrorState title={t.plan.planError} message={error.message} onRetry={() => constraints && buildPlan(constraints, begin())} />
      ) : null}

      {phase === "planning" ? <TravelLoader /> : null}
      {phase === "planning" ? (
        <div className="grid gap-4 md:grid-cols-[1fr_320px]" aria-hidden>
          <SkeletonStack rows={5} label={t.plan.building} />
          <div className="space-y-3">
            <Skeleton className="h-40" />
            <Skeleton className="h-24" />
          </div>
        </div>
      ) : null}

      {plan && planned && phase !== "planning" ? (
        <div className="grid items-start gap-5 md:grid-cols-[1fr_320px]">
          <div className="order-2 min-w-0 space-y-4 md:order-1">
            {showDiff && diff ? <DiffBanner result={diff.result} budget={diff.budget} onDismiss={() => setShowDiff(false)} /> : null}
            {error?.stage === "rebudget" ? (
              <ErrorState
                title={t.plan.rebudgetError(formatInr(error.budget ?? slider))}
                message={`${error.message} ${t.plan.unchanged}`}
                onRetry={error.budget !== undefined ? () => void applyBudget(error.budget as number) : undefined}
              />
            ) : null}
            {edits[0] ? (
              <Card className="diff-in flex flex-wrap items-center justify-between gap-3 border-leaf/40 bg-leaf-soft p-3" role="status">
                <div className="min-w-0 text-sm">
                  <p className="font-bold">{editText.removed(edits[0].title)}</p>
                  <p>
                    {editText.total(formatInr(edits[0].beforeTotal), formatInr(plan.itinerary.totals.totalInr))}
                    {" · "}
                    {editText.co2(formatCo2(edits[0].beforeCo2), formatCo2(plan.itinerary.totals.co2g))}
                  </p>
                  <p className="text-xs text-ink-soft">🧮 {editText.how}</p>
                </div>
                <Button variant="secondary" size="sm" disabled={busy || removingId !== null} onClick={undoEdit}>{editText.undo}</Button>
              </Card>
            ) : null}
            {editError ? <p role="status" className="text-sm text-signal">{editText.failed}</p> : null}
            <TripMap itinerary={plan.itinerary} />
            <Card className="p-4 sm:p-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold">
                  {t.plan.heading(plan.itinerary.days, prettifyId(plan.itinerary.city))}
                </h2>
                <span className="flex items-center gap-2">
                  <SaveTrip query={shownQuery} itinerary={rescue?.before.plan.itinerary ?? plan.itinerary} label={rescue ? rescueText.saveOriginal : undefined} />
                  <OfflineBadge source={plan.source} />
                </span>
              </div>
              <ItineraryView itinerary={plan.itinerary} constraints={planned} nameOf={nameOf} changedLegIds={changedLegIds} onRemove={rescue || busy ? undefined : (item) => void removeStop(item)} removingId={removingId} />
            </Card>
          </div>
          <aside className="order-1 space-y-3 md:sticky md:top-20 md:order-2">
            <TotalsCard itinerary={plan.itinerary} budget={current?.budget ?? null} partySize={planned.partySize} />
            <SavingsCard itinerary={plan.itinerary} partySize={planned.partySize} />
            {rescue ? (
              <Card className="space-y-2 p-3">
                <p className="text-sm font-semibold">{rescueText.recalculated}</p>
                <p className="text-xs text-ink-soft">{rescueText.bookmark}</p>
                <Button className="w-full" variant="secondary" disabled={busy} onClick={restoreBeforeRescue}>{rescueText.restore}</Button>
              </Card>
            ) : phase === "idle" ? <TripRescue key={current?.sliderValue} itinerary={plan.itinerary} constraints={planned} disabled={busy} onApply={commitRescue} /> : null}
            {phase === "rescuing" ? <p role="status">{rescueText.loading}</p> : null}
            {rescueNote ? <p role="status" className="text-sm">{rescueNote === "share" ? rescueText.longLink : rescueText.replayFailure}</p> : null}
            <Co2Badge co2g={plan.itinerary.totals.co2g} co2AllCabG={plan.itinerary.totals.co2AllCabG} />
            <Button
              variant="secondary"
              className="w-full border-leaf/40 text-leaf hover:border-leaf hover:bg-leaf-soft/50"
              disabled={busy}
              onClick={() => {
                const it = plan.itinerary;
                const link = planLink(
                  window.location.origin,
                  lastRun.current.text,
                  planned,
                  current && original && current.sliderValue !== original.sliderValue ? current.sliderValue : null,
                  rescue?.details,
                );
                if (!link) {
                  setRescueNote("share");
                  return;
                }
                const text = planShareText(
                  it,
                  {
                    heading: t.plan.heading(it.days, prettifyId(it.city)),
                    day: t.plan.day,
                    total: t.plan.shareTotal(formatInr(it.totals.totalInr)),
                    estimates: t.plan.shareEstimates,
                  },
                  link,
                );
                window.open(whatsappUrl(text), "_blank", "noopener,noreferrer");
              }}
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0">
                <path d="M13.5 6.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM6.5 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM13.5 17.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8.2 9l3.6-2M8.2 11l3.6 2" />
              </svg>
              {t.plan.share}
            </Button>
            {original?.budget != null ? (
              <BudgetSlider base={original.sliderBase ?? original.budget} value={slider} onInput={setSlider} onCommit={(v) => void applyBudget(v)} busy={phase === "rebudgeting"} />
            ) : null}
          </aside>
        </div>
      ) : null}

      {!plan && !constraints && phase === "idle" && !error ? (
        <p className="rounded-[20px] border border-dashed border-line px-4 py-6 text-center text-ink-soft">
          {t.plan.empty}
        </p>
      ) : null}
    </div>
  );
}
