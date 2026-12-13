# Fix prompts: audit of `main` @ edf5ff0 (13 Dec 2026)

Three read-only audits ran against `main` after PRs #4–#7 were merged:

- **Tester:** 96 API calls and a Playwright journey on desktop and mobile.
- **Code reviewer:** reviewed the whole codebase.
- **Demo/data auditor:** checked the hero journey, seed data, honesty copy and submission readiness.

All of these files live on `main`; agents fetch `origin/main` and read them from there. The full reports, with evidence, are in [docs/audit/](audit/): `TEST_REPORT.md` (T-xx), `CODE_REVIEW.md` (R-xx) and `DEMO_AUDIT.md` (D-xx).

**Baseline is green:** typecheck, lint, 148/148 tests in 20 files, and the build all pass. **Not tested:** the live LLM, OSRM, Open-Meteo, map tiles and the Vercel runtime, because the sandbox blocks them.

This file has three parts:

1. **Part 1** is the list of current problems, written as one prompt. Give it to any agent or person who needs the picture.
2. **Part 2** is seven fix prompts, one per agent, with write scopes that don't overlap. Paste one prompt into one agent.
3. **Part 3** is the human checklist: things no agent can do from the sandbox.

> ⏰ The submission deadline is today, Sun 13 Dec, 17:00 IST (aim to submit by then; the hard close is 18:00), and the AGENTS.md freeze starts at 14:00. The P0 work is agents 5 (C2), 2 (A2), 1 (B1) and 7 (D), plus the deploy in Part 3. Agents 3, 4 and 6 are P1/P2 hardening: merge them only if they are green before the freeze. The exact sequence is in **[Agent order](#agent-order)** below.

---

## Part 1: Current problems (prompt)

```text
You are joining SmartJourney AI (Plan → Move → Match), a Next.js 16 app for the Rack It Up 2026
hackathon. Repo: kshitij-prakash10/rack-it-up; audited at main @ edf5ff0. Run `git fetch origin main`
and read everything from origin/main: AGENTS.md, then docs/PROJECT_REVIEW.md. Below is the
verified list of open problems from three audits on 13 Dec 2026 (evidence on main:
docs/audit/TEST_REPORT.md, CODE_REVIEW.md, DEMO_AUDIT.md). Baseline checks are green; everything below is
behaviour, honesty, security or docs, not a build break.

P0: blocks the demo (30% of the score is "working demo")
1. NOT DEPLOYED. No Vercel project, README says "Live demo: TBD". (D-01)
2. Hero prompt has no airport leg. Landing chip 1 "Kal Bangalore ghoomna hai, budget 3000, raat ko
   safe travel chahiye" plans Indiranagar→Ulsoor first; chip 2 parses to 1 day, no budget. The
   working prompt "Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget
   3000, safe travel chahiye" exists only as data/fixtures/parse.json #3, not in HERO_PROMPTS
   (src/components/PromptBox.tsx:6-9) nor as an LLM few-shot (src/features/planner/parse.ts:22-27).
   (T-01, D-02, R-06)
3. The airport prompt opens OVER budget: ₹3,189 vs ₹3,000 ("₹189 over"). The API calls it
   withinBudget:true (10% tolerance, totals.ts:15-17); the slider back to ₹3,000 just restores
   the snapshot. Rebudget to ₹3,000 works (₹2,979, saves ₹210). The floor is ₹2,925, so ₹1,800 and
   ₹2,600 are infeasible. (D-03, R-09)
4. Demo script / README numbers are wrong (docs/DEMO_AND_PITCH.md §1–2, README):
   "5 options"→3; "₹290/75 min"→₹328 est./93 min; "cab ₹650 more"→reason compares Auto, ₹602
   more; "₹3,000→₹1,800 saved ₹420"→infeasible; "₹217 each"→₹147–485 each for 4 riders (straddles
   solo ₹328); "62% CO2"→54%; "two women"→3 shown. (T-02, D-04, R-06)
5. Plan and Move/Match price legs from different distance sources. Plan always routes offline,
   yet route.ts:63-65 reads the OSRM in-memory memo even when network:false. Rebudget
   alternatives (alternatives.ts:47-52) skip the memo. The same plan therefore costs ₹2,861
   cold and ₹3,003 warm, and rebudget shows a phantom "Auto (meter) → Auto (meter) −₹62".
   data/cache/osrm/bengaluru.json is empty, so on prod Move uses real OSRM km and the Plan row
   uses haversine. (D-05, R-02, T-06, PROJECT_REVIEW 1-3)

P1: fix before submission
6. Night-safety toggle does nothing. scorer.ts:64,388: safety:"high" only doubles a penalty
   that is zero by day and already doubled at night. 6 of 24,800 rankings change, all rounding
   ties. Copy still promises "Shorter walks and no late buses after dark" (MoveView.tsx:134,
   ConstraintChips.tsx:59-68, app/page.tsx:16,82), while the 22:00 hero pick is "Airport bus +
   auto" with a 🌙 Night bus chip. (R-01, T-03, D-06)
7. /api/plan/rebudget: no rate limit, no size caps, trusts client costs and co2AllCabG.
   30,000 legs → 200 in 1.6 s; costInr:-5000 → totalInr -₹2,193, feasible:true.
   (R-03, T-05, PROJECT_REVIEW 1-5)
8. LLM free-text plan `note` reaches the UI unchecked (features/planner/plan.ts:83, only
   .slice(0,200)), so invented prices and "safe" claims could be shown. Breaks AGENTS rules 4 and 12. (R-04)
9. Provider compatibility unverified: @ai-sdk/groq sends strict json_schema, and the default
   llama-3.3-70b-versatile may 400 (non-retryable → silent fallback). Gemini may reject `pattern`
   or ±2^53 int bounds in the schema. The live LLM path has never run. (R-05, D-11, PROJECT_REVIEW 0-4)
10. A hanging AI provider is retried on every request (parse 18 s + plan 18 s ≈ 36 s in the UI),
    with no failure cool-down like OSRM's. (T-04)
11. Hero leg offers "Auto (meter) ₹930" with a green "tariff" badge for a 34.5 km airport run
    (the BBMP meter doesn't apply), and the reason compares the bus against that auto. The cab low end
    ₹588 omits airport toll/pickup. (D-07, D-08)
12. Plan leg rows show "~₹ est." only for cab/bus. Metro slabs and autos on straight-line km have
    no badge. Move shows "tariff" on haversine autos and raw source IDs. (R-13, T-10, D-20)
13. Template reason text: "After dark we skip the 5254 m walk" for a walk already excluded (raw
    metres). Safest → "is the fastest option", Greenest → "the cheapest option". The validator
    misses bare "safe/safest" and accepts numbers attached to the wrong mode. (D-10, T-12, R-11)
14. Itinerary realism: Vidyarthi Bhavan dosa at 21:00 (closes ~20:00), CTR at midday (afternoon
    break), and a 13:00→21:00 gap on day 1. (D-13; timings need a human check)
15. Docs drift: README says 123 tests (148), "OSRM live with committed cache" (empty), lists
    api/geocode, scripts/, ORS, Delhi tariffs, "Licence: TBD" with no LICENSE. Pitch still has the
    Adaption beat and "cheapest-safest". TASKS.md not updated by PRs #4–#7 (T24/T37/T38/T39). INTERFACES
    says maxDuration 30 (plan is 60). (D-14, D-15, R-24, T-18, D-21)

P2: polish
16. Match: 3 companions listed but auto split "for 3 riders"; API cheaperThanSolo uses the midpoint
    (true) while UI says the range includes solo. (T-07, T-08, D-09, PROJECT_REVIEW 1-6)
17. Unbounded `interests`/originText strings go into the LLM prompt (cost / injection). (R-07)
18. One unroutable coordinate request puts OSRM into a 60 s global cool-down. No city/distance
    bounds: BLR→Delhi auto ₹42,277; same from/to → "Walk, free, 0 min". OSRM slot drift. (R-08,
    T-11, R-20)
19. Rate limiter: a malformed env value → NaN → no limit; clear() at 5,000 keys; no Retry-After;
    rejected hits extend the lockout. No security headers; X-Powered-By exposed. /api/health reports
    DEMO_MODE true when "false". (R-14, T-15, R-21, T-17, D-19)
20. Fallback parser misses "2000 mein", "3k each" (× party), "I land at … airport" as origin,
    Devanagari budget. Women-only fires on any "girl"/"women" mention. (R-16, T-13)
21. Rebudget/planner: party inferred as 1 when activity cost is 0 → fake savings (R-10);
    unknown originLandmarkId ignored silently; budget 0 gives "lower the slider" (T-16); copy
    "Night-safe option kept" (R-12, D-16); hostel nights vs. evening-before arrival (T-09, R-19:
    product decision); isNight hard-coded 21:00 (R-22).
22. UI: DEMO_MODE badge says "AI offline — the AI model didn't answer" (T-14); rain badge red at
    50% vs scorer 60% (R-15); contrast 3.84:1 / 4.23:1, focus rings removed, no aria-valuetext,
    no live region on Match results (R-17); slider value not snapped to step (R-18); match copy
    "reports are reviewed (Demo: nothing is sent)" and "Others see your first name and college"
    (R-12); "Safest" chip (D-16).
23. Data: missing landmarks Silk Board, Marathahalli, Hebbal, BTM (D-17). A seeded profile is named
    "Priya", the hero's name (D-18). Metro 10–25 km slabs may be ₹10 low (D-22, check). Airport
    metro status (D-23, check).
24. Test gaps: no test that safety changes the ranking, plan-cost == rebudget-alternative-cost,
    rebudget guards, a hero-number snapshot, or UI tests. (R-23)

Already fixed, don't redo: one shared AI deadline (1-1); plan snapshot/stale guards and slider
restore (2-11); "Total for N people" (1-7); planner schedules after arrival (#5); DEMO_MODE
skips the network (#6); Match recomputes the split after a block (#7). Verified OK: fare math,
split, totals, matcher filters, AI fallback chain on 500s, OSRM dead/hang fallback, 429 error
shape, labels "~₹ est." / "Demo data — fictional", attribution footer, no secrets client-side.
```

---

## Part 2: Fix prompts (one per agent)

### Agent order

Agents 1–6 have write scopes that don't overlap, so they can all **start at the same time**. The order matters only for **when each one rebases and merges**. Agent 7 starts only after the others have merged.

**Start order** (when to launch each agent):

| Wave | Start | Agents | Why |
|---|---|---|---|
| 1 | Now, in parallel | **5 C2** (geo + seed), **1 B1** (landing + plan UI), **2 A2** (planner), **3 A1** (API + AI), **4 C1** (scorer) | No dependencies at start. 2 and 4 rebase later (see below). |
| 2 | Now, or once 4 is up | **6 B2** (move + match UI) | Its copy has to match C1's new night rules, so it rebases on 4 before its final push. |
| 3 | After 1–6 have merged (or at the latest ~13:15 IST, with whatever has merged) | **7 D** (matcher + docs + demo script) | Re-captures every hero number from the merged build, so it has to come last. |

**Merge order** (squash-merge one at a time; each PR rebases on `main` and re-runs `pnpm typecheck && pnpm lint && pnpm test && pnpm build` before it merges):

1. **5 C2:** removes the OSRM memo leak and adds the shared offline routing helper. Agent 2's consistency test depends on it.
2. **1 B1:** hero chip and Compare link params (`party`, `pref`, `safety`). It is P0 and conflicts with nothing.
3. **2 A2:** auto-fit to budget, one price per option. Rebase on 5 first.
4. **3 A1:** rebudget guards, AI cool-down, headers. Then add the 400 mapping for C1's transport error if 4 has merged; otherwise it goes in a follow-up.
5. **4 C1:** real night rules, no airport auto, reason text.
6. **6 B2:** reads the Move params from 1 and copy that matches 4. Rebase on 1 and 4 first.
7. **7 D:** split semantics, re-captured numbers, demo script, README, TASKS. Merge last, before the 14:00 freeze if possible.

**If time runs short**, the minimum path to a demo is **5 → 1 → 2 → 7**, plus the deploy (Part 3, item 1), which runs in parallel and needs no agent. Skip 3, 4 and 6, and keep the demo script's night-rules wording hedged ("late buses rank lower").

**Hand-offs between agents** (each one writes these in its PR description; the next agent reads them from `main`):

- 5 → 2: the name of the offline routing helper.
- 4 → 3: the name of the transport input error to map to 400.
- 4 → 1, 6: the final night-rules wording.
- 2, 5, 4 → 7: the new feasible rule, the routing helper and the night-rules values, for INTERFACES and ARCHITECTURE.

### How to run them

> **IDs renumbered to T60–T66.** The audit-fix tasks first reused T50–T56, which clash with the post-hackathon tasks T50–T55 in TASKS.md. Branch names keep the old numbers; the task IDs and PRs are in the table below.

| # | Agent | Role | Task (PR) | Branch | Exclusive write scope | Priority | Merge order |
|---|---|---|---|---|---|---|---|
| 1 | Landing + Plan UI | B1 | T60 (#10) | `b/T50-hero-plan-ui` | `src/components/PromptBox.tsx`, `src/components/LandingPrompt.tsx`, `src/app/page.tsx`, `src/components/plan/**`, `src/components/ui/Badge.tsx` | **P0** | 2nd |
| 2 | Planner | A2 | T61 (#14) | `a/T51-planner-fit` | `src/features/planner/**` | **P0** | 3rd (after 5) |
| 3 | API, AI client, security | A1 | T62 (#13) | `a/T52-api-guards` | `src/app/api/**`, `src/lib/ai/**`, `src/lib/http/**`, `next.config.ts` | P1 | 4th |
| 4 | Transport scorer + reason | C1 | T63 (#12) | `c/T53-scorer-honesty` | `src/features/transport/**` | P1 | 5th |
| 5 | Geo + seed data | C2 | T64 (#11) | `c/T54-geo-seed` | `src/lib/geo/**`, `src/lib/seed/**`, `data/seed/bengaluru/{landmarks,places,tariffs}.json`, `data/cache/**` | **P0/P1** | 1st |
| 6 | Move + Match UI | B2 | T65 (#15) | `b/T55-move-match-ui` | `src/components/move/**`, `src/components/match/**`, `src/components/LegPicker.tsx`, `src/components/map/**`, `src/app/move/**`, `src/app/match/**`, `src/app/globals.css` | P1 | 6th (after 1 and 4) |
| 7 | Matcher + docs + pitch | D | T66 (this PR) | `d/T56-script-docs` | `src/features/matcher/**`, `data/seed/bengaluru/profiles.json`, `docs/**` (except `docs/audit/`), `README.md`, `LICENSE` | **P0** | **7th, last**: re-captures numbers after the others merge |

Rules for running them:

- **Schemas are frozen.** No prompt changes `src/lib/schemas/`. If an agent needs to, it writes the proposal in its PR description instead.
- **`docs/TASKS.md`:** each agent adds only its own task line (now T60–T66). Agent 7 reconciles the rest.
- **Hero numbers will change.** Agents 2, 4 and 5 change plan numbers (auto-fit, airport auto, place slots, distance source). That is why agent 7 runs last and re-captures every number from the merged build.

### Common header (paste it in place of `<Common header>` at the top of each prompt)

```text
Repo kshitij-prakash10/rack-it-up. Get everything from main: run `git fetch origin main`, then
create your branch from origin/main in your own git worktree
(`git worktree add -b <branch> ../<branch> origin/main`), then `pnpm install`. Use your own dev port.
The files you need are all on main; read them from your worktree, not from any other branch or
local path:
- AGENTS.md and CLAUDE.md (rules and ownership);
- docs/FIX_PROMPTS.md (Part 1 = the problem list; your prompt is in Part 2);
- docs/audit/TEST_REPORT.md (T-xx), docs/audit/CODE_REVIEW.md (R-xx) and docs/audit/DEMO_AUDIT.md
  (D-xx): evidence and repro steps;
- docs/PROJECT_REVIEW.md, docs/INTERFACES.md, docs/ARCHITECTURE.md and docs/TASKS.md.
If any of these is missing, run `git pull origin main` again; if still missing, stop and ask.
Next.js 16 has breaking changes: read
node_modules/next/dist/docs before touching framework APIs. Edit ONLY files in your write scope;
if you need something elsewhere, write it in the PR description. Don't change src/lib/schemas/.
The LLM never does arithmetic; never claim "safe", "verified" or "live traffic". No secrets, no
new dependencies without a one-line reason. Before finishing run `pnpm typecheck && pnpm lint &&
pnpm test && pnpm build`, test the no-key fallback path, add your task line to docs/TASKS.md,
commit as `<type>(<scope>): … [T5x]`, push your branch and open a PR. Do NOT merge, deploy or push
to main. Report: changed files, tests added, how you tested fallback, before/after numbers.
```

---

### Prompt 1: B1 · Landing + Plan UI (P0)

```text
<Common header>. Role B (frontend). Branch b/T50-hero-plan-ui. Port 3250.
Write scope: src/components/PromptBox.tsx, src/components/LandingPrompt.tsx, src/app/page.tsx,
src/components/plan/**, src/components/ui/Badge.tsx.

Fix:
1. HERO PROMPT (P0, T-01/D-02). Make the FIRST chip in HERO_PROMPTS (PromptBox.tsx:6-9) exactly:
   "Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye"
   Keep a short English chip second, e.g. "Airport to Indiranagar at 10 pm, 2 days, ₹3,000 budget".
   Clicking chip 1 must give a plan whose Day-1 first leg is Airport → Indiranagar at 22:00.
2. COMPARE LINK CARRIES CONTEXT (T-06). In Itinerary.tsx:42 build the /move href with
   from, to, at, plus party=<partySize>, pref=<preference>, safety=<high|standard> from the plan's
   constraints (pass them down from PlanView). Agent B2 makes /move read these params. Use exactly
   these param names.
3. EST LABELS (R-13/T-10). Show "~₹ est." on every plan leg whose cost is not a fixed official
   fare: cab, bus, metro (slab estimate), and any leg whose routingSource is "haversine" (auto on
   straight-line km). Only walk (₹0) has no badge. Don't change schemas: derive it from mode and routingSource.
4. NIGHT COPY (R-01/D-06). Replace every promise of behaviour the scorer doesn't have. In
   ConstraintChips.tsx:59-68 and app/page.tsx:16,82, use: "Night rules after 21:00: long walks and
   late buses rank lower". Remove "no empty bus stops", "avoids … empty bus stops" and any "safe/safest".
5. DEMO_MODE BADGE (T-14). In ui/Badge.tsx, when source === "fixture", show "Demo mode — cached
   answer" (neutral colour, tooltip "Answered from a saved example; no AI call"). Keep "AI offline —
   rule-based mode" for source === "fallback".
6. SLIDER (R-18, R-17). In PlanSummary.tsx snap the slider base value to the step before comparing
   with the original value, so a click without a drag never fires a rebudget. Add
   aria-valuetext={formatInr(value)} and a visible focus ring (no bare focus:outline-none).
   If the plan's budget is 0/null, hide the slider and the "lower the budget slider" advice.

Acceptance: Playwright (desktop 1280×900 and mobile 390×844), with the server in fallback mode
(no keys):
- Chip 1 → airport leg first.
- Compare opens /move?...&party=..&pref=..&safety=...
- Every metro and auto leg shows "~₹ est.".
- The landing page has no "empty bus stops" or "safe" copy.
- DEMO_MODE=true shows the "Demo mode" badge.
- Clicking the slider thumb without dragging sends no rebudget request.
- Existing budget.test.ts still passes; add tests for any new pure helper.
```

### Prompt 2: A2 · Planner (P0)

```text
<Common header>. Role A (planner). Branch a/T51-planner-fit. Port 3251.
Write scope: src/features/planner/** (incl. tests). Rebase on C2's PR (c/T54-geo-seed) before the
final push if it has merged; it fixes the memo leak your consistency test relies on.

Fix:
1. AUTO-FIT ON OPEN (P0, D-03). In buildPlan, if constraints.budgetInr is set and the computed
   total > budget, run rebudget(itinerary, budget) once and return that result: plan + its diff
   summary. Add a planner warning, e.g. "Adjusted 3 rides to fit your ₹3,000." If it's still over
   at the floor, keep the existing infeasible warning. Expected on the hero prompt in fallback
   mode: total ≤ ₹3,000 (about ₹2,979). Add a vitest for exactly this prompt's constraints.
2. FEASIBLE MEANS WITHIN BUDGET (R-09). feasible = total ≤ budget; keep withinBudget's 10%
   tolerance only if something still needs it. Update the warnings to match. (Agent 7 updates
   ARCHITECTURE/INTERFACES; put the new rule in your PR description.)
3. ONE PRICE PER OPTION (R-02). Rebudget must never propose an alternative whose optionId equals
   the leg's chosenOptionId. Price alternatives from the same offline source as plan legs
   (committed cache → haversine; never the OSRM memo). Add a test: for every hero-plan leg, the
   plan leg cost equals the alternative with the same optionId. Add a test that the rebudget diff
   never lists X → X.
4. LLM NOTE GUARD (R-04). plan.ts:83: drop any LLM item note that contains a digit, ₹, or
   /\b(safe|safest|safety|verified|guarantee[d]?|live)\b/i. Reuse makeValidator if it fits;
   otherwise write a small pure filter with tests.
5. HONEST COPY (R-12/D-16). rebudget.ts:63,153: "Night-safe option kept" → "Kept options without
   long walks or late buses after 21:00"; "cheapest night-safe legs" → "cheapest legs that follow
   the night rules".
6. FEW-SHOT (D-02). parse.ts:22-27: add the airport hero prompt as a few-shot with origin
   blr_airport, destination indiranagar, departAt "22:00", days 2, budget 3000, safety high. Make
   sure the "Kal Bangalore ghoomna hai…" example no longer teaches a null origin when an origin is said.
7. FALLBACK PARSER (R-16/T-13), with tests for each:
   - "2000 mein" → budget 2000.
   - "3k each" with party N → budget 3000×N.
   - "I land at <X> airport" → origin blr_airport.
   - Devanagari "बजट 3000" → 3000 and "रात … सुरक्षित" → safety high.
   - Women-only only when "only|sirf|ke saath|with women" context is present, not on any "girl/women".
8. INPUT HYGIENE (T-16, R-10). Unknown originLandmarkId → warning "Couldn't find that start point;
   planned from your stay". Budget 0 → treat as no budget. In rebudget, if party size inference is
   ambiguous (per-head activity cost 0 and legs > 0), return the plan unchanged with the warning
   "Can't re-plan this itinerary safely" instead of fake savings.
9. Use transport/time isNight(city,…) instead of the hard-coded 21:00 (R-22), if exported;
   otherwise note it in the PR.

Out of scope: hostel-nights vs. evening-before arrival (T-09/R-19). It's a product decision;
write a recommendation in the PR.
Acceptance:
- New vitests pass.
- In fallback mode, the hero prompt opens ≤ budget.
- Rebudget to the same value is a no-op.
- No diff ever shows X → X.
- No LLM note with a digit or "safe" can reach the itinerary.
- Report before/after totals for the hero prompt at ₹3,000, ₹4,500 and ₹2,900.
```

### Prompt 3: A1 · API, AI client, security (P1)

```text
<Common header>. Role A (backend). Branch a/T52-api-guards. Port 3252.
Write scope: src/app/api/**, src/lib/ai/**, src/lib/http/**, next.config.ts (+ tests alongside).

Fix:
1. REBUDGET GUARDS (R-03/T-05). In src/app/api/plan/rebudget/route.ts:
   - Add rateLimited(req,"rebudget").
   - Reject with 400 in the standard error shape when: more than 60 items or 60 legs; any cost < 0
     or not finite; an unknown landmark ID (src/lib/seed lookup); budget < 0 or > 10,00,000.
   - Recompute co2AllCabG server-side, or ignore the client's value.
   - Re-price each leg's chosen option server-side rather than trusting leg.costInr. Call the
     planner's existing pricing helper if one is exported; if not, put the exact helper you need
     in the PR description for A2/C1, and enforce the guards anyway.
   Tests: a 30,000-leg body → 400; costInr -5000 → 400; the 9th call at limit 8 → 429.
2. PROMPT-INPUT CAPS (R-07). In /api/plan and /api/parse, before calling features: trim
   interests to ≤ 6 entries of ≤ 32 chars, keeping known tags only if a tag list exists; cap
   originText/destinationText/free text at 300 chars. 413 if the body is > 64 KB.
3. AI FAILURE COOL-DOWN (T-04). In src/lib/ai/client.ts remember per-provider failures: after
   a timeout, 5xx or 4xx, skip that provider for 60 s (configurable AI_COOLDOWN_MS), the same way
   osrm.ts does. A request whose whole chain is cooling down goes straight to the fallback in < 100 ms.
   Test with mocked fetch: a hang, then an instant fallback on the second call.
4. PROVIDER COMPAT (R-05). For Groq pass providerOptions { groq: { structuredOutputs: false } }
   (json_object + our own safeParse), unless the configured model is known to support
   json_schema. In the LLM-facing schema copies built in lib/ai (not src/lib/schemas), strip
   `pattern` and replace ±2^53 int bounds with small ranges (day 1–7, order 0–20) before sending.
   Unit-test the request body shape with mocked fetch for gemini, groq and openai.
5. RATE LIMITER (R-14/T-15). Use Number.isFinite(limit) ? limit : 60. Evict oldest keys instead
   of clear(). Don't record rejected hits. Add a Retry-After header to 429s. Comment that XFF is
   trusted only behind Vercel.
6. HEALTH (D-19). Report demoMode: process.env.DEMO_MODE === "true". Keep the key-presence booleans.
7. SECURITY HEADERS (R-21/T-17). In next.config.ts headers(): X-Content-Type-Options nosniff,
   Referrer-Policy strict-origin-when-cross-origin, X-Frame-Options DENY / frame-ancestors 'none',
   and a CSP that allows self, OSM tiles (tile.openstreetmap.org), and data: images.
   poweredByHeader: false. Verify the map still renders in `pnpm build && pnpm start`.

Acceptance:
- All new tests pass.
- curl drills: the rebudget abuse cases return 400/413/429; a hung mock provider gives ≤ 18 s on
  the first call and < 1 s on the second; the response headers are present; the /move map still
  loads tiles in the browser.
- Report the drill outputs.
```

### Prompt 4: C1 · Transport scorer + reason text (P1)

```text
<Common header>. Role C (transport). Branch c/T53-scorer-honesty. Port 3253.
Write scope: src/features/transport/** (incl. tests).

Fix:
1. MAKE NIGHT-SAFETY REAL (R-01/T-03). scorer.ts:64,388: today safety:"high" has no effect. With
   safety "high" AND night (use the seed nightPenaltyWindow via time.isNight):
   - exclude options with any walk segment > 500 m;
   - multiply the nightBus penalty so a late city bus loses to an auto/cab of similar cost.
   The 24 h airport bus (Vayu Vajra) keeps its lower seed penalty, so it may still win the hero
   leg: that's fine and honest. With safety "standard", use the current weights.
   Test: at least one Bengaluru pair at 22:30 where the #1 option differs between high and
   standard, and none differ at 12:00.
2. AIRPORT AUTO (D-07). Don't offer "Auto (meter)" when either endpoint is blr_airport or the
   road distance is > 20 km. The reason then compares against the cab.
3. AIRPORT CAB SURCHARGE (D-08). Add an airport toll + pickup fee to cab legs touching
   blr_airport. Read it from tariffs.json if C2 adds `airportSurchargeInr`; otherwise use a named
   constant (₹200) with a "needs check" comment, and flag it in the PR.
4. REASON TEXT (D-10/T-12):
   - Add the night-walk clause only when the walk option was ranked, not excluded; format the
     distance as km with one decimal.
   - Make the reason match the preference: Safest/"Safety first" → "ranks best on the night
     rules"; Greenest → "lowest CO2"; Cheapest → "cheapest"; Fastest → "fastest".
5. VALIDATOR (R-11). In reason.ts BANNED, add /\bsaf(e|est|ety)\b/i. Tighten the number check:
   each ₹ or min number in an LLM sentence must appear in the fact line of the mode named in that
   sentence. Tests: "Cab costs ₹328" is rejected when ₹328 is the bus fare; "safest" is rejected.
6. INPUT BOUNDS (T-11/R-08). In features/transport/index.ts: if from == to → return a clear "same
   place" result (no options, a message). If the coordinates are > 80 km apart or outside the city
   bbox from the seed, throw a typed error that the route maps to 400 (tell A1 the error name in
   the PR).

Acceptance:
- New tests pass.
- The hero leg at 22:00 no longer lists Auto (meter).
- Safety high vs standard changes at least one night ranking.
- No "safe/safest" in any template reason.
- Report the new hero-leg options and reason text.
```

### Prompt 5: C2 · Geo + seed data (P0/P1, merge first)

```text
<Common header>. Role C (data/maps). Branch c/T54-geo-seed. Port 3254.
Write scope: src/lib/geo/**, src/lib/seed/**, data/seed/bengaluru/{landmarks,places,tariffs}.json,
data/cache/** (+ tests). Not profiles.json (agent D).

Fix:
1. NO MEMO OFFLINE (P0, R-02/D-05). lib/geo/route.ts:63-65: when network:false, never read the
   in-memory OSRM memo; use committed cache → haversine only. Export one sync helper
   (e.g. offlineRoute(from,to)) that the planner and rebudget can share. Test: a warm memo does
   not change an offline result.
2. OSRM COOL-DOWN (R-08). osrm.ts:63-68: cool down only on network error, timeout or 5xx, not on
   NoRoute/4xx.
3. SLOT DRIFT (R-20). osrm.ts:29-32,49: advance nextSlot only when the call actually proceeds.
4. CACHE TOOLING (D-05). Add a script entry point inside src/lib/geo (e.g. warmCache.ts runnable
   with `pnpm tsx`) that fetches OSRM for a list of landmark pairs at ≤ 1 req/s and writes
   data/cache/osrm/bengaluru.json in the existing format. You can't reach OSRM from the sandbox,
   so ship the script plus a test with mocked fetch. A human runs it (Part 3). Include all hero
   pairs: blr_airport→indiranagar plus every leg of the hero plan.
5. PLACE TIMES (D-13). places.json: Vidyarthi Bhavan bestSlots → early_morning/morning_peak; CTR
   → early_morning. Mark both "needs check" in the notes field if one exists. Avoid two dosa stops on one day if
   a tag lets the planner tell them apart.
6. LANDMARKS (D-17). Add hebbal, silk_board, marathahalli, btm_layout with aliases ("Silk Board",
   "BTM", "BTM Layout", …). Coordinates must come from a reliable source; if you can't verify,
   mark them estimated in the same way existing entries are. Add the alias "kempegowda airport" →
   blr_airport, but not bare "kempegowda".
7. TARIFFS (D-08, D-22). Add `airportSurchargeInr: 200` with source "needs check" if the tariffs
   schema allows extra fields; otherwise leave it to C1's constant and say so. Don't change metro
   slabs without the BMRCL table. List D-22 under "needs human check" in the PR.

Acceptance:
- The seed-validation test still passes, and new tests pass.
- The same plan gives the same total before and after /api/transport calls on one server
  (curl drill).
- The warm-cache script runs against a mocked fetch.
- Report the changed hero plan items.
```

### Prompt 6: B2 · Move + Match UI (P1, after C1)

```text
<Common header>. Role B (frontend). Branch b/T55-move-match-ui. Port 3255. Rebase on C1
(c/T53-scorer-honesty) if it has merged, so your copy matches the new scorer.
Write scope: src/components/move/**, src/components/match/**, src/components/LegPicker.tsx,
src/components/map/**, src/app/move/**, src/app/match/**, src/app/globals.css.

Fix:
1. READ PLAN CONTEXT (T-06). src/app/move/page.tsx + MoveView: read party, pref, safety from the
   query (names exactly party, pref, safety, set by B1) and use them as the initial state. Bad
   values fall back to the current defaults.
2. NIGHT COPY (R-01/D-06/T-03). MoveView.tsx:134 toggle hint → "Night rules after 21:00: long walks
   excluded, late buses rank lower" (match C1's behaviour; if C1 hasn't merged, use "…long walks
   and late buses rank lower"). Rename the "Safest" preference chip to "Safety first" (D-16) and keep
   its value.
3. SOURCES + BADGES (R-13/D-20). OptionCard.tsx:45,83: when routingSource is haversine show
   "tariff · est. distance" instead of a green "tariff". Map raw source IDs to publisher names
   using tariffs.json `sources` (via src/lib/seed if it's exposed; otherwise a small map in the component).
4. RAIN (R-15). MoveView.tsx:203: red only at > 60% (the scorer threshold).
5. MATCH COPY (R-12, D-09):
   - CompanionCard.tsx:98 → "Demo: reports are not sent."
   - MatchView.tsx:233 → "In the real app, others would see only your first name and college."
   - Make the listed companions and the "for N riders" label agree. Show the rider count actually
     used by the split, and if fewer companions fit the vehicle, say "Top 2 fit an auto".
6. ACCESSIBILITY (R-17). Darken the leaf/signal text tokens in globals.css to ≥ 4.5:1 on their soft
   backgrounds (check with a contrast calculator; give the ratios in the PR). Restore visible focus
   rings in LegPicker and the inputs. Add role="status" to the Match results count.

Acceptance:
- Playwright on desktop and mobile in fallback mode: /move?…&party=6&pref=cheapest opens with
  those values, and fares match the plan row for the same leg.
- No "Safest", "no late buses" or "reports are reviewed" text remains.
- The Match rider count equals the split's N.
- axe or a manual contrast check passes on the badges.
- Screenshots go in the PR.
```

### Prompt 7: D · Matcher + docs + demo script (P0, run LAST)

```text
<Common header>. Role D (pitch/demo). Branch d/T56-script-docs. Port 3256. Start AFTER agents
1–6 have merged (or after as many as made it); rebase on the latest main.
Write scope: src/features/matcher/**, data/seed/bengaluru/profiles.json, docs/** (not docs/audit/),
README.md, LICENSE.

Fix:
1. SPLIT SEMANTICS (T-07/T-08/1-6). In matcher/split.ts and index.ts:
   - riders = min(1 + companions, vehicle capacity);
   - cheaperThanSolo is true only if the per-head HIGH end < the solo fare (it currently uses the
     midpoint);
   - expose the riders count used.
   Tests for auto (capacity 3) and cab (4).
2. PROFILE NAME (D-18). Rename seeded profile blr_p24 "Priya" (the hero's name) to another first name.
3. RE-CAPTURE THE HERO NUMBERS. Run `pnpm build && pnpm start` with no keys, paste the hero
   prompt "Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000,
   safe travel chahiye", and record on screen (Playwright screenshots in the PR):
   - plan total;
   - airport leg option/fare/minutes;
   - every Move option + reason text;
   - slider results at ₹4,500 and at the floor;
   - Match companions and per-head range;
   - the CO2 line.
   Use docs/audit/DEMO_AUDIT.md §2 as the template.
4. DEMO SCRIPT (T-02/D-04/D-09/D-15). Rewrite docs/DEMO_AND_PITCH.md §1–2 with ONLY the numbers
   from step 3, in a ≤ 2:50 timed table:
   - Remove the Adaption beat.
   - "cheapest-safest" → "cheapest sensible way, with night rules".
   - Never say "safe/safest", "live traffic", "cheaper than the bus" or "first ever".
   - Add a "spoken numbers to avoid" list and a note: "re-capture on prod in the recording mode
     (DEMO_MODE vs live); never mix localhost and prod numbers".
5. README (D-14). Test count = actual. Remove api/geocode, scripts/, ORS, Delhi tariffs and
   "OSRM live with committed cache" unless now true. Make the map-tile credit match the code
   (tile.openstreetmap.org). Leave "Live demo:" as TBD for the human. Add a 5-line "How it works".
   LICENSE: add MIT only if the team has agreed (otherwise leave a TODO in the PR description).
6. DOCS DRIFT (R-24/T-18/D-21):
   - TASKS.md: mark T24/T37 done (#6), T38 done (#4/#7), and T50–T56 with their PR numbers. Add
     "local only, not verified on prod" to every [x] whose acceptance says prod.
   - INTERFACES.md: plan maxDuration 60; the feasible rule (from A2); the planner's offline routing
     helper (from C2); the Move query params party/pref/safety.
   - ARCHITECTURE §4.3: the nightBus seed value and the new night rules from C1.
   - PROJECT_REVIEW.md: mark the fixed items with their PR numbers.

Acceptance:
- Matcher tests pass.
- Every number in DEMO_AND_PITCH and README matches a screenshot in the PR.
- grep -ri "safest\|live traffic\|Adaption\|₹1,800\|₹217\|five options" docs README.md finds no
  stale claim (except the "avoid" list).
```

---

## Part 3: Human checklist (agents can't do these from the sandbox)

1. **Deploy (P0, D-01).** Import the repo in Vercel and set env vars from `.env.example`:
   - one LLM key, plus `AI_MODEL` pinned to a model ID confirmed in that provider's console;
   - `DEMO_MODE=false`.

   Then open `/api/health` and paste the prod URL into README and the Unstop form.
2. **Live LLM smoke test (P1, R-05, D-11).** With the key, call `/api/parse` and `/api/plan` with the hero prompt and check `source:"live"`. If you get `fallback`, check the Vercel logs for a 400 from structured output; agent 3's fix covers Groq. Also verify the Groq free-tier change (14 Dec) and the Gemini 2.5 retirement date.
3. **Warm the routing cache (D-05).** On a laptop with network, run agent 5's warm-cache script, commit `data/cache/osrm/bengaluru.json` via a PR, and redeploy. Plan, Move and Match then agree on prod. If there's no time, record the video with `DEMO_MODE=true` and say "offline demo mode".
4. **Fact checks (needs a person).** These came from model knowledge or estimates:
   - Vidyarthi Bhavan and CTR hours (D-13);
   - airport cab toll and pickup fee (D-08);
   - BMRCL metro slabs above 10 km (D-22);
   - whether the airport metro is open (D-23);
   - Vayu Vajra fares;
   - coordinates for any new landmarks.
5. **Record and submit.**
   - Re-capture the numbers on prod in the mode you record.
   - Record the video (≤ 3:00).
   - Build the deck on the official template.
   - Make the repo public and pick a licence.
   - Freeze `main` at 14:00.
   - Submit on Unstop by 17:00 IST, then tag `submission-2026-12-13`.
