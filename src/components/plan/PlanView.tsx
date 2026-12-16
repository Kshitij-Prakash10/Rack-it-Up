"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Constraints, ParseResponse, PlanResponse, RebudgetResponse, Source } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { ApiClientError, errorMessage, isAbort, postJson } from "../api";
import { CoverageNotice, readCoverage, type CoverageDetails } from "./CoverageNotice";
import { formatInr, prettifyId } from "../format";
import { useLandmarks } from "../landmarks";
import { PromptBox } from "../PromptBox";
import { Badge, Button, Card, ErrorState, OfflineBadge, Skeleton, SkeletonStack, Spinner } from "../ui";
import { ConstraintChips } from "./ConstraintChips";
import { ItineraryView } from "./Itinerary";
import { BudgetSlider, Co2Badge, DiffBanner, TotalsCard } from "./PlanSummary";
import { budgetSliderRange } from "./budget";
import { SaveTrip } from "./SaveTrip";

type Phase = "idle" | "parsing" | "planning" | "rebudgeting";
type Stage = "parse" | "plan" | "rebudget";

/** One displayed plan and the budget it answers. `sliderValue` is the slider position that produced it. */
interface ShownPlan {
  plan: PlanResponse;
  /** Exact budget the user asked for; null when the original request had none. */
  budget: number | null;
  sliderValue: number;
}

export function PlanView({ initialQuery }: { initialQuery: string }) {
  const { nameOf } = useLandmarks();
  const { t } = useI18n();
  const [phase, setPhase] = useState<Phase>(initialQuery ? "parsing" : "idle");
  const [error, setError] = useState<{ stage: Stage; message: string; budget?: number; coverage?: CoverageDetails | null } | null>(null);
  const [parseSource, setParseSource] = useState<Source | null>(null);
  const [constraints, setConstraints] = useState<Constraints | null>(null);
  const [planned, setPlanned] = useState<Constraints | null>(null);
  // Snapshot of the plan as first built (never mutated by rebudgets) and the plan on screen.
  const [original, setOriginalState] = useState<ShownPlan | null>(null);
  const [current, setCurrentState] = useState<ShownPlan | null>(null);
  const [slider, setSlider] = useState<number>(0);
  // The last rebudget result vs the original plan, and whether its summary is showing.
  const [diff, setDiff] = useState<{ result: RebudgetResponse; budget: number } | null>(null);
  const [showDiff, setShowDiff] = useState(false);

  const ctrl = useRef<AbortController | null>(null);
  const seq = useRef(0); // bumps on every new request; late responses with an old id are ignored
  const lastQuery = useRef(initialQuery);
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

  async function run(text: string) {
    lastQuery.current = text;
    setShownQuery(text);
    const req = begin();
    // A new query starts from nothing, so a failed parse can't rebuild the previous trip.
    setPhase("parsing");
    setError(null);
    setConstraints(null);
    setPlanned(null);
    plannedRef.current = null;
    setParseSource(null);
    setOriginal(null);
    setCurrent(null);
    setDiff(null);
    setShowDiff(false);
    try {
      const res = await postJson<ParseResponse>("/api/parse", { text, city: null }, { signal: req.signal });
      if (isStale(req.id)) return;
      setConstraints(res.constraints);
      setParseSource(res.source);
      await buildPlan(res.constraints, req);
    } catch (e) {
      if (isAbort(e) || isStale(req.id)) return;
      const coverage = e instanceof ApiClientError && e.code === "city_not_covered" ? readCoverage(e.details) : null;
      setError({ stage: "parse", message: errorMessage(e), coverage });
      setPhase("idle");
    }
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

  // Auto-run once when arriving with ?q=
  useEffect(() => {
    if (!initialQuery) return;
    // Deferred so state updates happen in a callback, not the effect body.
    const t = setTimeout(() => void run(initialQuery), 0);
    return () => {
      clearTimeout(t);
      ctrl.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const plan = current?.plan ?? null;
  const dirty = useMemo(() => !!constraints && !!planned && JSON.stringify(constraints) !== JSON.stringify(planned), [constraints, planned]);
  const changedLegIds = useMemo(() => new Set(showDiff && diff ? diff.result.diff.map((d) => d.legId) : []), [diff, showDiff]);
  const busy = phase !== "idle";
  const offlineParse = parseSource === "fallback" || parseSource === "fixture";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">{t.ui.planKicker}</p>
        <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">
          {t.plan.title} <span className="text-gradient">{t.ui.planTitleEm}</span>
        </h1>
        <p className="mt-2 max-w-xl text-ink-soft">{t.plan.lede}</p>
      </div>

      <PromptBox initial={initialQuery} busy={phase === "parsing" || phase === "planning"} onSubmit={run} />

      {error?.stage === "parse" && error.coverage ? (
        <CoverageNotice hit={error.coverage} message={error.message} />
      ) : error?.stage === "parse" ? (
        <ErrorState title={t.plan.parseError} message={error.message} onRetry={() => run(lastQuery.current)} />
      ) : null}

      {phase === "parsing" ? (
        <div className="flex flex-wrap gap-2" role="status" aria-label={t.plan.understanding}>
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
          <ConstraintChips value={constraints} onChange={setConstraints} nameOf={nameOf} />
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

      {phase === "planning" ? (
        <div className="grid gap-4 md:grid-cols-[1fr_320px]">
          <SkeletonStack rows={5} label={t.plan.building} />
          <div className="space-y-3">
            <Skeleton className="h-40" />
            <Skeleton className="h-24" />
          </div>
        </div>
      ) : null}

      {plan && planned && phase !== "planning" ? (
        <div className="grid items-start gap-5 md:grid-cols-[1fr_320px]">
          <div className="order-2 space-y-4 md:order-1">
            {showDiff && diff ? <DiffBanner result={diff.result} budget={diff.budget} onDismiss={() => setShowDiff(false)} /> : null}
            {error?.stage === "rebudget" ? (
              <ErrorState
                title={t.plan.rebudgetError(formatInr(error.budget ?? slider))}
                message={`${error.message} ${t.plan.unchanged}`}
                onRetry={error.budget !== undefined ? () => void applyBudget(error.budget as number) : undefined}
              />
            ) : null}
            <Card className="p-4 sm:p-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold">
                  {t.plan.heading(plan.itinerary.days, prettifyId(plan.itinerary.city))}
                </h2>
                <span className="flex items-center gap-2">
                  <SaveTrip query={shownQuery} itinerary={plan.itinerary} />
                  <OfflineBadge source={plan.source} />
                </span>
              </div>
              <ItineraryView itinerary={plan.itinerary} constraints={planned} nameOf={nameOf} changedLegIds={changedLegIds} />
            </Card>
          </div>
          <aside className="order-1 space-y-3 md:sticky md:top-20 md:order-2">
            <TotalsCard itinerary={plan.itinerary} budget={current?.budget ?? null} partySize={planned.partySize} />
            <Co2Badge co2g={plan.itinerary.totals.co2g} co2AllCabG={plan.itinerary.totals.co2AllCabG} />
            {original?.budget != null ? (
              <BudgetSlider base={original.budget} value={slider} onInput={setSlider} onCommit={(v) => void applyBudget(v)} busy={phase === "rebudgeting"} />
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
