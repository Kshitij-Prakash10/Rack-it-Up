"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Constraints, ParseResponse, PlanResponse, RebudgetResponse, Source } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { ApiClientError, errorMessage, isAbort, postJson } from "../api";
import { formatInr, prettifyId } from "../format";
import { SaveTripButton } from "../account/saved/SaveTripButton";
import { useLandmarks } from "../landmarks";
import { MoonIcon, PinIcon, ShareIcon } from "../icons";
import { TripMap } from "../map/TripMap";
import { lessMotion } from "../motion/lessMotion";
import { PromptBox } from "../PromptBox";
import { planShareText, whatsappUrl } from "../share";
import { TravelLoader } from "../travel/TravelLoader";
import { Badge, Button, Card, ErrorState, OfflineBadge, RequestBar, Skeleton, SkeletonStack, Spinner } from "../ui";
import { ConstraintChips } from "./ConstraintChips";
import { CoverageNotice, readCoverage, type CoverageDetails } from "./CoverageNotice";
import { ItineraryView } from "./Itinerary";
import { BudgetSlider, Co2Badge, DiffBanner, TotalsCard } from "./PlanSummary";
import { budgetSliderRange } from "./budget";
import { PlanProgress } from "./progress/PlanProgress";
import { planLink, type SharedTrip } from "./shareLink";

type Phase = "idle" | "parsing" | "planning" | "rebudgeting";
type Stage = "parse" | "plan" | "rebudget";

/** One displayed plan and the budget it answers. `sliderValue` is the slider position that produced it. */
interface ShownPlan {
  plan: PlanResponse;
  /** Exact budget the user asked for; null when the original request had none. */
  budget: number | null;
  sliderValue: number;
}

export function PlanView({ initialQuery, shared }: { initialQuery: string; shared?: SharedTrip }) {
  const { nameOf } = useLandmarks();
  const { t } = useI18n();
  const [phase, setPhase] = useState<Phase>(initialQuery ? "parsing" : "idle");
  const [error, setError] = useState<{ stage: Stage; message: string; budget?: number; coverage?: CoverageDetails | null } | null>(null);
  const [parseSource, setParseSource] = useState<Source | null>(null);
  const [constraints, setConstraints] = useState<Constraints | null>(null);
  // The request the plan on screen came from.
  const [planText, setPlanText] = useState(initialQuery);
  const [planned, setPlanned] = useState<Constraints | null>(null);
  // Snapshot of the plan as first built (never mutated by rebudgets) and the plan on screen.
  const [original, setOriginalState] = useState<ShownPlan | null>(null);
  const [current, setCurrentState] = useState<ShownPlan | null>(null);
  const [slider, setSlider] = useState<number>(0);
  // The last rebudget result vs the original plan, and whether its summary is showing.
  const [diff, setDiff] = useState<{ result: RebudgetResponse; budget: number } | null>(null);
  const [showDiff, setShowDiff] = useState(false);
  const [requestOpen, setRequestOpen] = useState(!initialQuery);
  const [activeLandmarkId, setActiveLandmarkId] = useState<string | null>(null);

  const ctrl = useRef<AbortController | null>(null);
  const seq = useRef(0); // bumps on every new request; late responses with an old id are ignored
  const lastRun = useRef<{ text: string; shared?: SharedTrip }>({ text: initialQuery, shared });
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

  /** `from` holds the details of a shared link; a prompt typed here has none. */
  async function run(text: string, from?: SharedTrip) {
    lastRun.current = { text, shared: from };
    setPlanText(text);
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
      const c = { ...res.constraints, ...from?.edits };
      setConstraints(c);
      setParseSource(res.source);
      await buildPlan(c, req);
      if (from?.newBudget != null && !isStale(req.id)) openAtBudget(from.newBudget);
    } catch (e) {
      if (isAbort(e) || isStale(req.id)) return;
      const coverage = e instanceof ApiClientError && e.code === "city_not_covered" ? readCoverage(e.details) : null;
      setError({ stage: "parse", message: errorMessage(e), coverage });
      setPhase("idle");
    }
  }

  /** Move the slider to a shared budget, if it is a position this plan's slider has. */
  function openAtBudget(value: number) {
    const base = originalRef.current?.budget;
    if (base == null) return;
    const { min, max, step } = budgetSliderRange(base);
    if (value < min || value > max || (value - min) % step !== 0) return;
    setSlider(value);
    void applyBudget(value);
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
    const t = setTimeout(() => void run(initialQuery, shared), 0);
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
  // The slider budget, when it was moved away from the one the plan was built for.
  const movedBudget = current && original && current.sliderValue !== original.sliderValue ? current.sliderValue : null;
  // Undefined when the request is too long for a link; such a trip can't be saved either.
  const tripHash = planned ? planLink("", planText, planned, movedBudget).split("#")[1] : undefined;
  const offlineParse = parseSource === "fallback" || parseSource === "fixture";

  const hasPlan = Boolean(plan && planned && phase !== "planning");

  function pickLandmarkFromMap(id: string) {
    setActiveLandmarkId(id);
    const el = document.getElementById(`stop-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: lessMotion() ? "auto" : "smooth", block: "center" });
      el.focus({ preventScroll: true });
    }
  }

  function jumpToChangedLeg() {
    const el = document.querySelector<HTMLElement>('[data-leg-changed="true"]');
    el?.scrollIntoView({ behavior: lessMotion() ? "auto" : "smooth", block: "center" });
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold sm:text-4xl">{t.plan.title}</h1>
        <p className="mt-1 max-w-xl text-sm text-ink-soft sm:text-base">{t.plan.lede}</p>
      </div>

      {hasPlan && plan && planned ? (
        <RequestBar
          expanded={requestOpen}
          onToggle={() => setRequestOpen((o) => !o)}
          editLabel={t.redesign.editTrip}
          doneLabel={t.redesign.hide}
          summary={
            <>
              <span className="inline-flex min-w-0 max-w-full items-center gap-1.5 font-bold text-ink">
                <PinIcon size={15} className="text-metro" />
                {prettifyId(plan.itinerary.city)}
              </span>
              <span className="text-ink-soft">
                {plan.itinerary.days} {plan.itinerary.days === 1 ? "day" : "days"}
              </span>
              {current?.budget != null ? <span className="font-semibold text-ink">{formatInr(current.budget)}</span> : null}
              {planned.safety === "high" ? (
                <Badge tone="metro">
                  <MoonIcon size={12} />
                  Night rules on
                </Badge>
              ) : null}
              {offlineParse ? <OfflineBadge source={parseSource} /> : <Badge tone="metro">{t.plan.readByAi}</Badge>}
            </>
          }
        >
          <div className="space-y-4">
            <PromptBox
              initial={lastRun.current.text || initialQuery}
              busy={phase === "parsing" || phase === "planning"}
              onSubmit={(text) => {
                setRequestOpen(false);
                void run(text);
              }}
            />
            {constraints ? (
              <div>
                <h2 className="mb-2 text-sm font-bold text-ink">{t.plan.understood}</h2>
                <ConstraintChips value={constraints} onChange={setConstraints} nameOf={nameOf} />
                {dirty ? (
                  <div className="mt-3 flex items-center gap-2">
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() => {
                        setRequestOpen(false);
                        void buildPlan(constraints, begin());
                      }}
                    >
                      {t.plan.update}
                    </Button>
                    <span className="text-sm text-ink-soft">{t.plan.changed}</span>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </RequestBar>
      ) : (
        <>
          <PromptBox
            initial={initialQuery}
            busy={phase === "parsing" || phase === "planning"}
            onSubmit={(text) => {
              setRequestOpen(false);
              void run(text);
            }}
          />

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
              <ConstraintChips value={constraints} onChange={setConstraints} nameOf={nameOf} />
              {dirty || (!plan && phase === "idle") ? (
                <div className="mt-3 flex items-center gap-2">
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={() => {
                      setRequestOpen(false);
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
        </>
      )}

      {error?.stage === "plan" ? (
        <ErrorState title={t.plan.planError} message={error.message} onRetry={() => constraints && buildPlan(constraints, begin())} />
      ) : null}

      {phase === "planning" ? <TravelLoader vehicle="auto" /> : null}
      {phase === "planning" ? (
        <div className="grid gap-4 md:grid-cols-[1fr_320px]" aria-hidden>
          <SkeletonStack rows={5} label={t.plan.building} />
          <div className="space-y-3">
            <Skeleton className="h-40" />
            <Skeleton className="h-24" />
          </div>
        </div>
      ) : null}

      {hasPlan && plan && planned ? (
        <div className="grid items-start gap-5 md:grid-cols-[1fr_330px]">
          <div className="order-2 min-w-0 space-y-4 md:order-1">
            {error?.stage === "rebudget" ? (
              <ErrorState
                title={t.plan.rebudgetError(formatInr(error.budget ?? slider))}
                message={`${error.message} ${t.plan.unchanged}`}
                onRetry={error.budget !== undefined ? () => void applyBudget(error.budget as number) : undefined}
              />
            ) : null}
            <TripMap
              itinerary={plan.itinerary}
              activeLandmarkId={activeLandmarkId}
              onHoverLandmark={setActiveLandmarkId}
              onPickLandmark={pickLandmarkFromMap}
            />
            <Card className="p-4 sm:p-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold">
                  {t.plan.heading(plan.itinerary.days, prettifyId(plan.itinerary.city))}
                </h2>
                <OfflineBadge source={plan.source} />
              </div>
              <ItineraryView
                itinerary={plan.itinerary}
                constraints={planned}
                nameOf={nameOf}
                changedLegIds={changedLegIds}
                activeLandmarkId={activeLandmarkId}
                onHoverLandmark={setActiveLandmarkId}
              />
            </Card>
          </div>
          <aside className="order-1 space-y-3 md:sticky md:top-20 md:order-2">
            <TotalsCard itinerary={plan.itinerary} budget={current?.budget ?? null} partySize={planned.partySize} />
            {original?.budget != null ? (
              <BudgetSlider base={original.budget} value={slider} onInput={setSlider} onCommit={(v) => void applyBudget(v)} busy={phase === "rebudgeting"} />
            ) : null}
            {phase === "rebudgeting" ? <TravelLoader vehicle="auto" /> : null}
            {showDiff && diff ? (
              <DiffBanner
                result={diff.result}
                budget={diff.budget}
                onDismiss={() => setShowDiff(false)}
                onJumpToChanges={jumpToChangedLeg}
              />
            ) : null}
            <Co2Badge co2g={plan.itinerary.totals.co2g} co2AllCabG={plan.itinerary.totals.co2AllCabG} />
            <Button
              variant="secondary"
              className="w-full border-leaf/40 text-leaf hover:border-leaf hover:bg-leaf-soft hover:text-leaf"
              onClick={() => {
                const it = plan.itinerary;
                const text = planShareText(
                  it,
                  {
                    heading: t.plan.heading(it.days, prettifyId(it.city)),
                    day: t.plan.day,
                    total: t.plan.shareTotal(formatInr(it.totals.totalInr)),
                    estimates: t.plan.shareEstimates,
                  },
                  planLink(window.location.origin, planText, planned, movedBudget),
                );
                window.open(whatsappUrl(text), "_blank", "noopener,noreferrer");
              }}
            >
              <ShareIcon size={15} />
              {t.plan.share}
            </Button>
            {tripHash ? <SaveTripButton trip={{ hash: tripHash, city: plan.itinerary.city, days: plan.itinerary.days, totalInr: plan.itinerary.totals.totalInr }} /> : null}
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
