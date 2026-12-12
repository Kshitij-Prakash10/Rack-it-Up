"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Constraints, ParseResponse, PlanResponse, RebudgetResponse, Source } from "@/lib/schemas";
import { errorMessage, isAbort, postJson } from "../api";
import { prettifyId } from "../format";
import { useLandmarks } from "../landmarks";
import { PromptBox } from "../PromptBox";
import { Badge, Button, Card, ErrorState, OfflineBadge, Skeleton, SkeletonStack, Spinner } from "../ui";
import { ConstraintChips } from "./ConstraintChips";
import { ItineraryView } from "./Itinerary";
import { BudgetSlider, Co2Badge, DiffBanner, TotalsCard } from "./PlanSummary";

type Phase = "idle" | "parsing" | "planning" | "rebudgeting";
type Stage = "parse" | "plan" | "rebudget";

export function PlanView({ initialQuery }: { initialQuery: string }) {
  const { nameOf } = useLandmarks();
  const [phase, setPhase] = useState<Phase>(initialQuery ? "parsing" : "idle");
  const [error, setError] = useState<{ stage: Stage; message: string } | null>(null);
  const [parseSource, setParseSource] = useState<Source | null>(null);
  const [constraints, setConstraints] = useState<Constraints | null>(null);
  const [planned, setPlanned] = useState<Constraints | null>(null);
  const [plan, setPlan] = useState<PlanResponse | null>(null);
  const [baseBudget, setBaseBudget] = useState<number | null>(null);
  const [slider, setSlider] = useState<number>(0);
  const [rebudget, setRebudget] = useState<{ result: RebudgetResponse; budget: number } | null>(null);
  const ctrl = useRef<AbortController | null>(null);
  const lastQuery = useRef(initialQuery);

  const fresh = () => {
    ctrl.current?.abort();
    ctrl.current = new AbortController();
    return ctrl.current.signal;
  };

  async function buildPlan(c: Constraints, signal: AbortSignal) {
    setPhase("planning");
    setError(null);
    setRebudget(null);
    try {
      const res = await postJson<PlanResponse>("/api/plan", { constraints: c }, { signal });
      setPlan(res);
      setPlanned(c);
      const base = c.budgetInr ?? res.itinerary.budgetInr ?? res.itinerary.totals.totalInr;
      setBaseBudget(base > 0 ? base : null);
      setSlider(base);
      setPhase("idle");
    } catch (e) {
      if (isAbort(e)) return;
      setError({ stage: "plan", message: errorMessage(e) });
      setPhase("idle");
    }
  }

  async function run(text: string) {
    lastQuery.current = text;
    const signal = fresh();
    setPhase("parsing");
    setError(null);
    setPlan(null);
    setRebudget(null);
    try {
      const res = await postJson<ParseResponse>("/api/parse", { text, city: null }, { signal });
      setConstraints(res.constraints);
      setParseSource(res.source);
      await buildPlan(res.constraints, signal);
    } catch (e) {
      if (isAbort(e)) return;
      setError({ stage: "parse", message: errorMessage(e) });
      setPhase("idle");
    }
  }

  async function applyBudget(newBudget: number) {
    if (!plan || newBudget === (rebudget?.budget ?? baseBudget)) return;
    const signal = fresh();
    setPhase("rebudgeting");
    setError(null);
    try {
      const res = await postJson<RebudgetResponse>(
        "/api/plan/rebudget",
        { itinerary: plan.itinerary, newBudgetInr: newBudget, preference: planned?.preference ?? "balanced" },
        { signal },
      );
      setPlan({ itinerary: res.itinerary, source: plan.source });
      setRebudget({ result: res, budget: newBudget });
      setPhase("idle");
    } catch (e) {
      if (isAbort(e)) return;
      setError({ stage: "rebudget", message: errorMessage(e) });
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

  const dirty = useMemo(() => !!constraints && !!planned && JSON.stringify(constraints) !== JSON.stringify(planned), [constraints, planned]);
  const changedLegIds = useMemo(() => new Set(rebudget?.result.diff.map((d) => d.legId) ?? []), [rebudget]);
  const busy = phase !== "idle";
  const offlineSource = plan?.source === "fallback" || plan?.source === "fixture" ? plan.source : parseSource === "fallback" || parseSource === "fixture" ? parseSource : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-extrabold sm:text-5xl">Plan</h1>
        <p className="mt-2 max-w-xl text-ink-soft">Describe the trip in one line — city, days, budget, anything about safety or interests.</p>
      </div>

      <PromptBox initial={initialQuery} busy={phase === "parsing" || phase === "planning"} onSubmit={run} submitLabel="Plan my trip" />

      {error?.stage === "parse" ? <ErrorState title="Couldn't read that request" message={error.message} onRetry={() => run(lastQuery.current)} /> : null}

      {phase === "parsing" ? (
        <div className="flex flex-wrap gap-2" role="status" aria-label="Understanding your request">
          {[80, 110, 96, 130, 90].map((w) => (
            <Skeleton key={w} className="h-8 rounded-full!" style={{ width: w }} />
          ))}
        </div>
      ) : null}

      {constraints && phase !== "parsing" ? (
        <Card className="p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">What we understood</h2>
            <div className="flex items-center gap-1.5">
              {offlineSource ? <OfflineBadge source={offlineSource} /> : <Badge tone="metro">Read by AI</Badge>}
            </div>
          </div>
          <ConstraintChips value={constraints} onChange={setConstraints} nameOf={nameOf} />
          {dirty || (!plan && phase === "idle") ? (
            <div className="mt-3 flex items-center gap-2">
              <Button
                size="sm"
                disabled={busy}
                onClick={() => {
                  void buildPlan(constraints, fresh());
                }}
              >
                {phase === "planning" ? <Spinner /> : null}
                {plan ? "Update plan" : "Build plan"}
              </Button>
              {dirty ? <span className="text-sm text-ink-soft">You changed some details.</span> : null}
            </div>
          ) : null}
        </Card>
      ) : null}

      {error?.stage === "plan" ? (
        <ErrorState title="Couldn't build the plan" message={error.message} onRetry={() => constraints && buildPlan(constraints, fresh())} />
      ) : null}

      {phase === "planning" ? (
        <div className="grid gap-4 md:grid-cols-[1fr_320px]">
          <SkeletonStack rows={5} label="Building your plan" />
          <div className="space-y-3">
            <Skeleton className="h-40" />
            <Skeleton className="h-24" />
          </div>
        </div>
      ) : null}

      {plan && phase !== "planning" ? (
        <div className="grid items-start gap-5 md:grid-cols-[1fr_320px]">
          <div className="order-2 space-y-4 md:order-1">
            {rebudget ? <DiffBanner result={rebudget.result} budget={rebudget.budget} onDismiss={() => setRebudget(null)} /> : null}
            {error?.stage === "rebudget" ? <ErrorState title="Couldn't re-plan for that budget" message={error.message} /> : null}
            <Card className="p-4 sm:p-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold">
                  {plan.itinerary.days}-day plan for {prettifyId(plan.itinerary.city)}
                </h2>
                <OfflineBadge source={plan.source} />
              </div>
              <ItineraryView itinerary={plan.itinerary} nameOf={nameOf} changedLegIds={changedLegIds} />
            </Card>
          </div>
          <aside className="order-1 space-y-3 md:sticky md:top-20 md:order-2">
            <TotalsCard itinerary={plan.itinerary} />
            <Co2Badge co2g={plan.itinerary.totals.co2g} co2AllCabG={plan.itinerary.totals.co2AllCabG} />
            {baseBudget ? (
              <BudgetSlider base={baseBudget} value={slider} onInput={setSlider} onCommit={applyBudget} busy={phase === "rebudgeting"} />
            ) : null}
          </aside>
        </div>
      ) : null}

      {!plan && !constraints && phase === "idle" && !error ? (
        <p className="rounded-[20px] border border-dashed border-line px-4 py-6 text-center text-ink-soft">
          Pick an example above or type your own. You&apos;ll get a day-by-day plan with every ride priced.
        </p>
      ) : null}
    </div>
  );
}
