# SmartJourney AI: project review (12 Dec 2026)

**Audience:** teammates and AI agents picking up the work. **Commit reviewed:** `bf7bc79` on `claude/stoic-keller-wwxr3m` (same as `main`).
**Method:** read every file in `src/` and `data/`, ran typecheck/lint/test/build, then ran the production build locally (`pnpm start -p 3200`) and called every API route with curl. There is no LLM key, and the sandbox blocks OSRM, Open-Meteo and OSM tiles, so **only the offline/fallback path was exercised**.

> Line numbers are as of `bf7bc79`. Re-check them before editing.
>
> **Status update (13 Dec, T66):** items fixed since are marked **Fixed #PR** in §6. Audit-fix PRs: #10 (T60), #14 (T61), #13 (T62), #12 (T63), #11 (T64), #15 (T65). Everything was verified locally (offline mode), not on prod.

> **Status update (16 Dec, semi-final upgrade, T72–T76):** Explore India (`/explore`, `GET /api/explore`, `data/india/atlas.json`), Move in all 11 seeded cities (city chips, city-aware defaults; fixes the 400 `invalid_leg` when comparing a Delhi plan leg, which used to send `city: bengaluru`), the `city_not_covered` guard (previously "3 days in Shimla" silently planned Bengaluru), a CSS/pointer-event motion system and a landing-page refresh. **252 tests** (28 files) pass, `next build` passes; verified locally on the production build in offline mode (no LLM key; OSM tiles blocked in the sandbox). Remaining gaps: Match profiles are Bengaluru-only; Explore copy is English-only; atlas coordinates are approximate.

---

## 1. TL;DR

| | Status |
|---|---|
| Build health | Green: `typecheck`, `lint`, **123/123 tests** (16 files), `next build` all pass |
| Plan → Move → Match | All three work end to end **without an LLM** (rule-based parser, template planner, template reasons) |
| Deployed? | **No.** T02 is not done and no Vercel project exists. Working deployed demo = **30% of the score** |
| Live LLM / OSRM / weather / tiles | **Never run.** Code exists, with timeouts and fallbacks, but nothing has been tested against real services |
| DEMO_MODE / fixtures | **Not built.** `data/fixtures/` doesn't exist. `DEMO_MODE` is only echoed by `/api/health` |
| Hero story vs. app | **Doesn't match yet.** The canonical Priya prompt yields a plan with **no airport leg**. ₹3,000 → ₹1,800 is **infeasible**. The hero leg shows **3 options, not 5**. Cab and split numbers in the script are wrong (§7) |
| Biggest risks | (1) not deployed; (2) hero script/prompt don't match app output; (3) first live LLM run happens on prod; (4) timeout budget can exceed `maxDuration` |

**Verdict:** the engineering is solid for 24 hours of work. The code is pure, tested and honest about estimates. What's left is mostly **integration and story**, not features. Do the P0 items in §9 before adding anything new.

---

## 2. What was built

### 2.1 Pages (owner B)

| Route | File | What it does |
|---|---|---|
| `/` | `src/app/page.tsx`, `src/components/LandingPrompt.tsx` | Landing page and prompt box. Hero prompts are in `src/components/PromptBox.tsx:6` |
| `/plan?q=` | `src/components/plan/PlanView.tsx` | Calls parse, then plan. Shows editable constraint chips (`ConstraintChips.tsx`), the day-by-day list (`Itinerary.tsx`), totals, the CO2 badge, and the budget slider with diff banner (`PlanSummary.tsx`) |
| `/move?from&to&at` | `src/components/move/MoveView.tsx` | Leg picker, depart time, party size, night-safety toggle, preference switch. Recommended card with reason and a "Why?" facts list, ranked `OptionCard`s, and a Leaflet map (`map/LegMap*.tsx`, straight line only) |
| `/match?from&to&at` | `src/components/match/MatchView.tsx` | Ride form plus "about you" form. Shows the split card, up to 3 `CompanionCard`s (masked connect, share trip, report/block) and safety copy. Labelled "Demo data — fictional profiles" |

### 2.2 API routes (owner A; thin handlers)

| Route | Calls | LLM? | Rate-limited? | `maxDuration` |
|---|---|---|---|---|
| `GET /api/health` | `providerSummary()` | no | no | default |
| `GET /api/landmarks` | `getLandmarks()` | no | no | 30 |
| `POST /api/parse` | `parseRequest` (`features/planner/parse.ts`) | yes, with rule-based fallback | yes | 30 |
| `POST /api/plan` | `buildPlan` (`features/planner/plan.ts`) | yes, with template fallback | yes | **60** (INTERFACES says 30) |
| `POST /api/plan/rebudget` | `rebudget` (`features/planner/rebudget.ts`) | no | **no** | 30 |
| `POST /api/transport` | `compareLeg(..., {network:true, withReason:true})` | reason only | yes | 30 |
| `POST /api/match` | `findCompanions(..., {withWhy:true})` | "why" only | yes | 30 |

All handlers use `parseBody` and `errorResponse` (`src/lib/http/respond.ts`) and return the `{error:{code,message},fallbackUsed}` error shape. Bad input returns 400; this was checked.

### 2.3 Feature modules

| Module | Owner | Key files | How it works |
|---|---|---|---|
| **Transport scorer** | C | `features/transport/{scorer,fares,time,co2,facts,reason,index}.ts` | `compareLeg` resolves endpoints (landmark ID, or coordinates snapped to a landmark within 500 m). Then `getRoute` (committed cache → in-memory memo → OSRM → haversine × 1.35) and optional Open-Meteo. `buildDrafts` builds walk, metro (+ walk/auto access), airport bus (+ last mile) **or** city bus, auto and cab. `rankOptions` normalises min-max with floors (`MIN_SPAN`) and applies the weights from ARCHITECTURE §4.2. Safety weight ×2 at night or with `safety=high`; night-walk, night-bus and rain penalties. `buildFacts` feeds `llmReason` (validator: every number must appear in the facts) or `templateReason` |
| **Planner** | A | `features/planner/{parse,fallback,plan,template,totals,options,alternatives,rebudget}.ts` | **Parse:** LLM → `Constraints`, or regex/Hinglish `fallbackParse`. Landmark IDs are always resolved in code (`resolvePlaceText` → `resolveLandmark`, alias/Levenshtein). **Plan:** LLM picks places from a candidate list (`finalizeDraft` drops unknown IDs and overwrites costs from seed) or the deterministic `templateItems`. `assembleDays` adds stay bookends and the arrival item. `buildLegs` runs `compareLeg` offline per consecutive pair. `computeTotals` does the arithmetic. **Rebudget:** greedy downgrade by ₹ saved per extra minute, or upgrade by minutes saved per ₹. Night rule: never swap into a walk segment over 500 m or into a bus. Alternatives come from `alternatives.ts` (offline `scoreLeg`) |
| **Matcher** | D | `features/matcher/{filters,score,split,explain,profiles,index}.ts` | Hard filters: city, discoverable, 18+ bands, symmetric same-gender opt-in, ±window, both ends within 2 km. Score: 0.5·Jaccard(interests), 0.25·time overlap, 0.15·budget, 0.1·style. Top 3. `computeSplit` uses riders = 1 + companions, capped by capacity (cab 4, auto 3). The LLM "why" sees non-identifying facts only, with a template fallback |
| **AI client** | A | `lib/ai/{client,providers}.ts` | `generateStructured` / `generateReason` on AI SDK v7 `generateText` (+ `Output.object`). Per-attempt timeout (`AI_TIMEOUT_MS`, 18 s; reason ≤ 12 s), one retry, then the next provider. Returns `null`, never throws. In-memory cache of 200 entries. Providers: google → groq → openai → openrouter, picked from whichever keys are present |
| **Geo** | C | `lib/geo/{route,osrm,weather,haversine}.ts` | OSRM: 4 s timeout, ≥1 s spacing per instance, 60 s cool-down after a failure. Weather: 3 s timeout, 1 h cache, 5 min cool-down. **No ORS** (it is in the `RoutingSource` enum only) |
| **Seed** | C | `lib/seed/{load,schemas}.ts`, `data/seed/bengaluru/*.json` | Imported statically and Zod-validated lazily. 32 landmarks, 37 places, 40 profiles, one `tariffs.json`. `data/cache/osrm/bengaluru.json` has **`"routes": {}`** (empty) |

---

## 3. Architecture and data flow

```
/plan  ──POST /api/parse──► parseRequest ─► generateStructured(Constraints) ──null──► fallbackParse
                                          └► resolvePlaceText (code-only landmark IDs)
       ──POST /api/plan───► buildPlan ─► llmItems (candidate list) ──null──► templateItems
                                       └► buildLegs ─► compareLeg(network:false) per pair ─► computeTotals
       ──POST /api/plan/rebudget (client sends whole Itinerary) ─► rebudgetWith(defaultAlternatives → scoreLeg offline)
/move  ──POST /api/transport ─► compareLeg(network:true) ─► getRoute (cache→memo→OSRM→haversine) + Open-Meteo ─► scoreLeg ─► reason
/match ──POST /api/match ─► filters → score → top3 → computeSplit(compareLeg offline) → explain (LLM/template)
```

- **Code owns every number.** I confirmed this: the LLM never returns a number that reaches the UI. Plan costs are overwritten from seed (`plan.ts:80`). Reasons are rejected if they contain numbers that aren't in the facts (`reason.ts:15`).
- **State is held by the client.** Rebudget gets the full `Itinerary` from the browser. There is no DB.
- **Planner → transport coupling.** `alternatives.ts` imports `scoreLeg`, `haversineRoute`, `getCachedRoute` and `getTariffs` directly, which bypasses the documented `compareLeg` interface. The suggested fix is a sync `compareLegOffline()` export from `features/transport` (owner C), which planner would then use.

---

## 4. Verification performed (12 Dec, sandbox)

| Command | Result |
|---|---|
| `pnpm typecheck` (`next typegen && tsc --noEmit`) | pass |
| `pnpm lint` | pass, 0 warnings |
| `pnpm test` | **16 files, 123 tests, all pass** (~0.9 s). Vite prints a CJS/ESM config warning, which is harmless |
| `pnpm build` | pass. 13 routes; `/` static, the rest dynamic |
| `pnpm start -p 3200` + curl | all routes respond; results below |

**API results (fallback mode, no key, no network):**

| Case | Result | Note |
|---|---|---|
| `GET /api/health` | `ok:true, provider:null, demoMode:false, commit:null` | `commit` only comes from `VERCEL_GIT_COMMIT_SHA` |
| parse: Priya prompt *"Kal Bangalore ghoomna hai, budget 3000, raat ko safe travel chahiye"* | bengaluru, 2 days, ₹3,000, safety high, hinglish, timeSlot night, **origin/destination null** | matches T18, but there is **no airport leg** downstream |
| parse: *"Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye"* | blr_airport → indiranagar, 22:00, 2 days, ₹3,000, high | **use this as the hero prompt** (§9) |
| parse: *"I land at Bangalore airport at 9:40 pm, going to Indiranagar hostel…"* | origin **missed** (no "X to Y" / "X se Y") | fallback parser limitation |
| parse: *"Delhi 2 din ghumna hai 2000 mein"* | city delhi, **budget null** ("2000 mein" not parsed) | P2 |
| plan (Priya constraints) | 29 ms. Total **₹2,861** (activities ₹2,150 incl. 2 × ₹700 hostel, transport ₹711), within budget, 8 legs, CO2 2.8 kg vs 4.7 kg all-cab | no airport leg |
| plan (+ airport origin, 22:00) | total **₹3,189**, still "within budget" (≤ 1.1 × ₹3,000). Arrival leg = Airport bus + auto ₹328, 93 min. CO2 3.5 kg vs 7.6 kg (−4.1 kg, 54%) | |
| rebudget → ₹2,600 | no airport leg: feasible, saved ₹264 (4 autos → bus/walk). With airport leg: **infeasible**, floor **₹2,925** | |
| rebudget → ₹1,800 | **infeasible in both cases** (floors ₹2,597 / ₹2,925). Banner says so honestly and suggests skipping VV Puram (₹250) | the demo script promises a successful ₹1,800 swap |
| rebudget → ₹4,000 | upgrades 3 metro legs → auto (+₹491) | works |
| transport blr_airport → indiranagar 22:00, all 5 preferences × 2 safety levels | **3 options only**: Airport bus + auto ₹328 / 93 min; Auto ₹930 / 74 min; Cab ₹588–1,937 / 60 min. balanced/cheapest/greenest → bus; fastest/safest → cab. `routingSource: haversine` (34.5 km). Safety toggle changes nothing at 22:00 | no metro (airport has no `metroStation`); walk is dropped above 10 km; city bus is skipped on airport legs |
| transport majestic → mg_road 09:00 | 5 options; Metro + walk ₹30 est. / 19 min wins | the full 5-mode comparison only appears on city legs |
| transport mg_road → church_street 23:30 | Walk (300 m) recommended at night | correct (under the 500 m night threshold) |
| match women-only, cab | Meera (21:50), Ananya (22:00), Riya (22:10). Split 4 ways: ₹147–485 each; best solo = Airport bus + auto ₹328; `cheaperThanSolo: true` (per-head midpoint ₹316 vs ₹328) | marginal claim (§6, P1-6) |
| match as a man | women with `sameGenderOnly` are never returned | correct |
| bad JSON / empty text / unknown landmark | 400 with `bad_json` / `invalid_request` / `invalid_leg` | correct |
| 62 rapid `/api/parse` calls | 429 from call 55 (my earlier calls count toward the same 60/10 min limit) | works per instance |
| rebudget with a 6.5 MB body (27k legs) | **200 in 1.6 s** | no size cap, no rate limit |
| rebudget with `costInr: -5000` and unknown landmark | 200, `totalInr: -2139`, `feasible: true` | accepts tampered input |
| transport Bengaluru → Delhi coordinates | Auto ₹42,244, 8,050 min | no distance sanity cap |

**Not tested:** live LLM (any provider), OSRM, Open-Meteo, map tiles, Vercel runtime (cold starts, `maxDuration`), real phones, screen readers. UI was checked only by HTTP 200 on each page, not in a browser.

---

## 5. Feature assessment vs plan and judging

| Area | Plan target | Actual | Judging impact |
|---|---|---|---|
| Deployed demo (30%) | Prod URL since M0 | Not deployed | **Biggest gap**; fix today |
| Move (hero) | 5 modes, reason, est. labels, night/rain | Solid on city legs. Hero airport leg has 3 options and a template reason | Technical depth ✔; demo script needs real numbers |
| Plan | LLM draft, code totals, slider + diff | Works; template plans are sensible. Slider floor is limited by fixed stay cost | Impact story weakens if ₹1,800 fails on stage |
| Match | ≥2 same-leg companions, women-only, split | Works; 3 companions on the hero leg | Safety-by-design copy is good |
| CO2 badge | vs all-cab | Works (−4.1 kg / 54% on the airport plan) | ✔ |
| Hinglish | LLM + fallback | Fallback handles the core prompts; misses some phrasings | Untested with a live LLM |
| Reliability | DEMO_MODE, fixtures, fallback drill | Fallback works offline; DEMO_MODE and fixtures absent | Demo Day risk |
| Honesty labels | ~₹ est., est. traffic, demo data | Mostly good (§6, P2 items) | ✔ |

---

## 6. Known problems and risks (prioritised)

**P0 = blocks a credible submission/demo · P1 = fix before submission if possible · P2 = polish or post-submission.**

| # | Pri | Problem | Where | Owner | Suggested fix |
|---|---|---|---|---|---|
| 0-1 | P0 | Not deployed; no prod URL, no preview flow | T02 | A | Deploy checklist in §9.2 once the user approves |
| 0-2 | P0 | **Fixed #10, #14** (hero chip + few-shot). Canonical Priya prompt gives **no airport leg**, so hero step 2 ("tap Airport → Indiranagar") can't be done from the plan. The LLM few-shot example in `parse.ts:22` also returns null origin for it | `PromptBox.tsx:7`, `parse.ts:22`, DEMO_AND_PITCH §1 | D + B (+A) | Make the hero prompt *"Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye"* (verified with the fallback parser). Update `HERO_PROMPTS`, DEMO_AND_PITCH, and add the matching few-shot example |
| 0-3 | P0 | **Fixed T66 (this PR)**: script re-captured from the merged build. Demo script numbers don't match the app: ₹1,800 infeasible (floor ₹2,925 with the airport leg); "five options" → 3; "cab ₹650 → ₹217 each" → band ₹588–1,937, ₹147–485 each; the "skip 900 m walk" line never appears on the hero leg | DEMO_AND_PITCH §1–2, PLAN M3, TASKS T26 | D | Rewrite with real outputs (§7). Either demo ₹3,000 → ₹2,600 on a city-only plan, or build 1-6 first |
| 0-4 | P0 | Live LLM never run. Risks: Gemini structured output rejecting the `HHMM` regex / int min-max in `Constraints`; AI SDK v7 `Output.object` behaviour; prompts untested | `lib/ai/client.ts`, `lib/schemas/constraints.ts` | A | With a key locally: run parse/plan/transport/match for the hero cases; record `source:"live"`; capture responses as fixtures (T24) |
| 1-1 | P1 | **Fixed #6** (one shared AI deadline). Timeout budget can exceed limits. Parse: 18 s attempt → 2nd provider 18 s = 36 s > `maxDuration=30`. Client `postJson` default timeout 35 s < possible plan LLM time (2 × 18 s + legs). There is no overall deadline in `generateStructured` | `client.ts:15,50`, `api/parse/route.ts:8`, `components/api.ts:35` | A (+B) | Add an overall deadline per call (e.g. parse 20 s, plan 25 s). Set `AI_TIMEOUT_MS≈10000`. Give `/api/plan` a 60 s client timeout |
| 1-2 | P1 | **Partly fixed #6** (parse fixtures + DEMO_MODE; no plan fixture yet). DEMO_MODE / fixtures not built (T24/T37). `Source:"fixture"` is never produced. Health's `demoMode` flag is cosmetic | `data/fixtures/` (missing) | A | Implement T24 + T37 after 0-4; extend `seed.test.ts` to validate fixtures |
| 1-3 | P1 | **Fixed #11, #14** for Plan ↔ rebudget (same offline price). Move on prod still uses live OSRM until the cache is warmed (FIX_PROMPTS Part 3 #3). **Plan ↔ Move inconsistency.** Plan legs use offline routing (haversine), `rainCheck:false` and the trip's pref/party. "Compare" links to `/move` with only from/to/at, so Move uses OSRM (once reachable), safety high, party 1, balanced. Fares and picks can differ from the plan row. The in-memory route memo (`route.ts:26`) lets OSRM results leak into later offline plans, so the same plan can differ by instance | `plan.ts:163`, `Itinerary.tsx:42`, `MoveView.tsx:41` | C + B | Do T13: warm the committed cache for all landmark pairs used by places (the cache wins in both paths). Pass `pref`, `safety`, `party` in the Compare URL |
| 1-4 | P1 | **Fixed #12, #10, #15** (real night rules; copy "late buses rank lower"). Contradictory night-safety copy: the plan warns *"Night legs avoid long walks and buses"* while the 22:00 arrival leg is **Airport bus + auto** (the scorer only penalises night buses; rebudget forbids swapping *into* buses) | `plan.ts:213`, `scorer.ts:222` night-bus penalty | A | Reword to "…avoid long walks; late buses are ranked lower", or exclude buses at night when `safety=high` (decide as a team) |
| 1-5 | P1 | **Fixed #13**. `/api/plan/rebudget` has no rate limit or payload caps and trusts client costs (negative totals accepted; 6.5 MB processed) | `api/plan/rebudget/route.ts`, `itinerary.ts` (no `.max()`/`.min(0)`) | A | Add `rateLimited(req,"rebudget")`. Route-level guards (legs/items ≤ 60, costs ≥ 0, known landmarks) so no schema change is needed. Long-term: recompute leg costs server-side |
| 1-6 | P1 | **Fixed #15, T66** ("Top N fit" note; `cheaperThanSolo` uses the per-head high end). Split assumes **all** top-3 companions ride (riders = 4) and compares per-head midpoints using a cab band whose low end has no surge. "Splitting is cheaper" holds by ₹12 (₹316 vs ₹328) and flips with 2 companions (₹421) | `matcher/split.ts:18`, `index.ts:90` | D | Show per-head for 2/3/4 riders, or base `cheaperThanSolo` on the per-head max. Wording: "could be cheaper" |
| 1-7 | P1 | **Fixed #4** ("Total for N people"). Totals card says **"Per person"** but totals are whole-party (activities × partySize; leg fares are whole-party) | `PlanSummary.tsx:44`, `totals.ts:10` | B (+A) | Say "Total for N people" (needs partySize → schema gap 8-1) or drop the claim |
| 1-8 | P1 | **Fixed T66** (annotated "local only, not verified on prod"). TASKS.md marks prod-dependent acceptance as `[x]` (§8) | `docs/TASKS.md` | all / D | Re-open or annotate "local only" |
| 1-9 | P1 | Hero data unverified: landmark coordinates from model knowledge; Vayu Vajra fares/drop points estimated; metro slabs 6–25 km interpolated | `data/seed/bengaluru/*.json` | C | VERIFY.md P1 rows; geocode the hero landmarks once (≤ 1 rps, custom UA) |
| 2-1 | P2 | **Fixed #12** (> 80 km → 400). No distance sanity cap for coordinate requests (BLR → Delhi auto ₹42,244) | `transport/index.ts:31` | C | Reject > 80 km or "outside city bounds" → 400 |
| 2-2 | P2 | **Fixed #11**. OSRM throttle reserves a slot even when it rejects (`wait > 2000`), so `nextSlot` drifts forward under bursts and later calls get rejected | `osrm.ts:47` | C | Only advance `nextSlot` when the call proceeds |
| 2-3 | P2 | **Partly fixed #13** (finite limit, LRU eviction, Retry-After, XFF only on Vercel; still in-memory per instance). Rate limiter and LLM cache are in-memory per instance. `hits.clear()` at 5,000 keys resets everyone. The IP comes from `x-forwarded-for` (spoofable off-Vercel; OK on Vercel) | `lib/http/ratelimit.ts` | A | Acceptable for the hackathon; document it. Upstash/KV post-hack |
| 2-4 | P2 | **Fixed #12**. Reason validator bans "100% safe"/"verified" but not bare "safe"/"safest" (the matcher validator does) | `transport/reason.ts:12` vs `matcher/explain.ts:44` | C | Align with AGENTS rule 12 |
| 2-5 | P2 | **Fixed #12** (51/630 night rankings change). Safety toggle has no effect at night (`isNight` already doubles the weight). Move defaults `safety:"high"`, API defaults `standard` | `scorer.ts:64`, `MoveView.tsx:41` | C/B | Hint text: "always on after 21:00" |
| 2-6 | P2 | **Fixed #15**. Rain badge turns red at ≥ 50%; scorer penalises at > 60% | `MoveView.tsx:203` vs `scorer.ts:56` | B | Use 60 |
| 2-7 | P2 | Map uses `tile.openstreetmap.org` (OSM tile policy; plan said OpenFreeMap) and a straight line only | `LegMapInner.tsx:36` | B | OK for the demo; switch tiles if traffic grows |
| 2-8 | P2 | **Fixed #15, #10**. `OptionCard` shows raw source IDs (e.g. `research-notes-bus-estimate`). Auto shows a "tariff" badge even when distance is a straight-line estimate | `OptionCard.tsx:83` | B/C | Map IDs to names (DATA §8) |
| 2-9 | P2 | **Partly fixed #5, #11** (stops after arrival; meal slots). Itinerary UX: "Morning · Check in" after a 22:00 arrival. Tight-budget days have no evening item. Dinner at 21:00 at Vidyarthi Bhavan (check opening hours) | `template.ts:149,178` | A/C | Night check-in slot for arrival day; verify `bestSlots` |
| 2-10 | P2 | **Fixed #14**. Fallback parser misses: "₹2000 mein", "3k each" (per-person budget → total), "land at the airport" (origin) | `fallback.ts` | A | Add regexes + tests (T35) |
| 2-11 | P2 | **Fixed #4**. Raising the slider after lowering it upgrades from the downgraded itinerary and may not restore the original plan | `PlanView.tsx:83` | B | Keep the original itinerary; always rebudget from it |
| 2-12 | P2 | **Fixed #13**. No security headers (CSP, frame-ancestors) | `next.config.ts` | A | Add `headers()` |
| 2-13 | P2 | Duplicated helpers: `haversineKm` in `matcher/filters.ts` vs `lib/geo`; `isNight` in `planner/totals.ts` hard-codes 21:00 vs seed `nightPenaltyWindow` | — | C/D/A | Reuse the shared helpers |
| 2-14 | P2 | Delhi is in the `City` enum but has no seed. Parse can return `delhi`; plan silently falls back to Bengaluru with a warning; Move/Match hard-code bengaluru | `enums.ts:3` | C | Fine until T34/T52; mention in demo Q&A |
| 2-15 | P2 | **Partly fixed #6, #13, #14, #15** (AI-client, route-guard, planner and Move helper tests; no UI tests). Test gaps: no route-handler tests, no AI-client tests (mocked provider: retry/timeout/validation), no UI tests, no test pinning the hero numbers used in the script | — | A/B | Add a "hero snapshot" test so the script can't drift silently |

**Security checklist:** keys are only read in `lib/ai/providers.ts` (`server-only`). No `NEXT_PUBLIC_` anywhere. `.env*` is gitignored except `.env.example` (names only). Error responses don't leak stack traces. Logs truncate error messages and never log user text. ✔

---

## 7. Data accuracy caveats (say these honestly in Q&A)

| Item | Status | Effect on the demo |
|---|---|---|
| Landmark lat/lon (32) | From model knowledge, **not geocoded** | Distances ±; hero airport coords look right (13.1989, 77.7063) |
| Road distance | Haversine × 1.35 (cache empty; OSRM blocked here) | Airport → Indiranagar = 34.5 km (real road ≈ 37–40 km) |
| Auto tariff | Official (₹36 / 2 km + ₹18/km, ×1.5 22:00–05:00) | Airport auto ₹930 at night. In practice autos rarely do airport runs; consider excluding auto on airport legs |
| Metro slabs | ≤ 6 km and max ₹90 reported; **6–25 km interpolated** (estimated) | Labelled est. |
| Metro at airport | None in seed (airport line not open) | No metro option on the hero leg |
| Vayu Vajra | **Estimated** ₹8/km, clamped ₹150–350; drop points assumed | Hero bus fare ₹328 is an estimate |
| BMTC city bus | Estimated (no primary source); Shakti free-travel scheme not applied | — |
| Cab band | low = base + km + min with no surge; high = high rates × surge (night/peak 2.0, MoRTH cap) | Very wide: ₹588–1,937 on the hero leg |
| CO2 | Bus/auto/taxi sourced; metro estimated | Badge is labelled "estimated" |
| Places / hostel | Costs estimated; hostel ₹700/night per person is a fixed ₹1,400 for 2 days | Why rebudget can't reach ₹1,800 |
| Profiles | 40 fictional, `isDemo: true`; 10 on airport → Indiranagar | Labelled |

**Real numbers to use in the script** (fallback mode, haversine; re-check after the cache is warmed or OSRM is live):
- Hero leg, 22:00, balanced: **Airport bus + auto ₹328 est., 93 min**. Auto (meter) ₹930, 74 min. Cab ₹588–1,937 est., 60 min. Template reason: *"Airport bus + auto is the cheapest option: ₹328 est., 93 min. Auto (meter) is 19 min faster but costs about ₹602 more."*
- Plan (airport prompt): **₹3,189**. Rebudget floor **₹2,925** (saves ₹264 by swapping 4 daytime autos to bus/walk).
- Split (women-only, cab, 3 companions): **₹147–485 each** vs best solo ₹328.
- CO2: **3.5 kg vs 7.6 kg all-cab (−4.1 kg, 54%)**.

---

## 8. Doc / code drift

| Doc says | Code does | Fix (owner) |
|---|---|---|
| **Fixed T66.** DEMO_AND_PITCH §1–2: ₹3,000 → ₹1,800 swaps legs; 5 ranked options on the hero leg; cab ₹650 → ₹217; "skip 900 m walk" | See §7: infeasible; 3 options; band ₹588–1,937; no walk option on the airport leg | Rewrite with §7 numbers (D) |
| **Fixed T66** (annotated). TASKS T03, T05, T18, T19, T22, T23, T26, T28, T29, T30 `[x]` with "on prod" acceptance | Nothing deployed | Annotate "local only; prod pending T02" (D/A) |
| TASKS T12 `[x]` "ORS fallback" | Not implemented (`RoutingSource` has `"ors"`, never used) | Cut or re-open (C) |
| TASKS T15 "ranks 5 modes for Airport → Indiranagar" | 3 options on that leg | Correct the acceptance text or add an option (C) |
| TASKS T16/T17 "fixture" / "validates every seed + fixture file" | No fixtures; `Source:"fixture"` never produced | Re-open under T24 (A) |
| TASKS T08/T09 file names (`auto_tariff.json`, `metro_fares.json`, `common/*`…) | Single `data/seed/bengaluru/tariffs.json` | Update the task text (C) |
| TASKS T32 "route polylines per mode" | Straight dashed line, OSM tiles | Update (B) |
| TASKS T36 "e.g. 20 / 10 min" | Default `RATE_LIMIT_PER_10MIN=60` | Fine; note it |
| ARCHITECTURE §2 folder layout (`planner/prompt.ts validate.ts recompute.ts`) | `parse/plan/template/totals/options/alternatives/rebudget.ts` | Update the tree (A) |
| ARCHITECTURE §4.5 test #2 (Delhi auto) | No Delhi seed, so no test | Mark deferred to T34 |
| **Fixed T66.** INTERFACES: every route `maxDuration = 30` | `/api/plan` uses 60 | Update the doc |
| INTERFACES: planner uses `compareLeg` | Rebudget imports scorer internals | Add `compareLegOffline` (C) and switch (A) |
| README repo tree: `api/geocode`, `scripts/` (warm-cache, embed-seed), "OSRM/ORS/haversine, geocode" | None exist | Trim the README tree (D) |
| README "Routes: OSRM, live with a committed cache" | Cache is empty; OSRM never reached | Say "OSRM when reachable, else straight-line estimate" until T13 (D) |
| README status: "Deploys to Vercel with zero config" | Plausible but unverified | Confirm at T02 |

---

## 9. Next steps to demo-ready

### 9.1 Ordered task list

| Order | Task | TASKS ID | Owner | Done when |
|---|---|---|---|---|
| 1 | Switch the hero prompt to the airport version (0-2); add it as an LLM few-shot example | — (new) | D + B + A | `/plan?q=…` shows the airport leg first |
| 2 | Rewrite the demo script / video beats with real numbers (§7). Pick a reachable slider target or wait for #7 | T46 prep | D | Every on-screen number matches the app |
| 3 | Local live-LLM smoke test with one key (user to provide it; never commit). Fix schema/provider issues | T18/T22 follow-up | A | `source:"live"` for parse + plan; reason `llm` on transport |
| 4 | Timeout budget fix (1-1) | — | A | Worst case < `maxDuration` and < client timeout |
| 5 | **Deploy** (§9.2), after the user approves | T02 | A | Prod URL + `/api/health` shows the commit |
| 6 | Warm the routing cache for all place-landmark pairs (+ hero) via a script (≤ 1 rps, custom UA), committed. Run it from a machine with network | T13 | C | `routingSource:"cache"` on plan and Move; numbers consistent |
| 7 | Optional: rebudget can also drop/replace a paid activity with a free one in the same area, so low budgets become feasible honestly | T25 follow-up | A (algo C) | ₹1,800 reachable or clearly explained |
| 8 | Hero fixtures + DEMO_MODE | T24, T37 | A | `DEMO_MODE=true` gives hero answers in < 1 s with no network |
| 9 | Copy fixes: night-safety wording (1-4), "Per person" (1-7), split wording (1-6), Compare link params (1-3) | — | A/B/D | — |
| 10 | Rebudget guards + rate limit (1-5) | T36 follow-up | A | Oversized or negative payloads → 400 |
| 11 | Fallback drill on prod: no key / dead `OSRM_BASE_URL` / DEMO_MODE | T39 | A + C | All three complete the hero journey |
| 12 | Bug bash on a phone + laptop | T38 | all | Two clean run-throughs |
| 13 | README getting started + live/estimated/mocked table refresh; TASKS/docs drift (§8) | T40, T06 | D | — |
| 14 | Video ≤ 3:00, deck on the official template | T46, T47 | D (+B) | Numbers match the app |
| 15 | Freeze, tag, submit by 17:00 Sun | T48, T49 | A, D | Tag `submission-2026-12-13` |

Cut unless ahead: T33 geocode search, T34 Delhi, T35 parser polish beyond 2-10, embeddings (Jaccard is fine), ORS.

### 9.2 Deploy checklist (T02), only after the user says "deploy"

1. vercel.com → Add New Project → import the repo. Framework is auto-detected (Next.js 16); build `pnpm build`; Node 20+/22.
2. Env vars for **Production + Preview**: one LLM key (`GOOGLE_GENERATIVE_AI_API_KEY` or `GROQ_API_KEY`), optionally `AI_PROVIDER`/`AI_MODEL`, a fallback provider key, and `AI_TIMEOUT_MS=10000`. Leave `OSRM_BASE_URL` as default, `GEOCODER_USER_AGENT=SmartJourneyHackathon/0.1`, `DEMO_MODE=false`, `RATE_LIMIT_PER_10MIN=60`. **No `NEXT_PUBLIC_`**.
3. Production branch = `main`; previews per PR.
4. After deploy, check: `/api/health` shows `provider` set and `commit` = latest `main` SHA. The hero prompt shows "Read by AI", not "AI offline". `/move` default shows `routingSource` `osrm` or `cache` and a weather badge. The map tiles load. `/match` shows 3 companions.
5. Fallback drill (T39) on a preview: remove the key → "AI offline — rule-based mode", journey still works. Set `OSRM_BASE_URL=https://invalid.example` → "straight-line estimate". DEMO_MODE once T37 exists.
6. Paste the prod URL into the README "Live demo" and "Health check" lines.

---

## 10. How to continue safely

- **Read order:** this file → `docs/TASKS.md` → `docs/INTERFACES.md` (in-process contracts) → `docs/ARCHITECTURE.md` → `docs/DATA.md` (if touching numbers) → `docs/DEMO_AND_PITCH.md`.
- **Rules that matter most** (AGENTS.md): schemas in `src/lib/schemas` are frozen (`schema:` PR + announcement). Edit only your role's folders. The LLM never does arithmetic. Every external call needs a timeout and a fallback. Never commit `.env*`. Label estimates. Small PRs; update TASKS.md in the PR.
- **Commands:** `pnpm install --frozen-lockfile` · `pnpm dev` · `pnpm typecheck && pnpm lint && pnpm test` · `pnpm build && pnpm start -p 3200` · single test file: `pnpm vitest run src/features/transport/scorer.test.ts`.
- **Quick API smoke** (with the server on :3200):
  - `curl -XPOST localhost:3200/api/parse -H 'content-type: application/json' -d '{"text":"Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye"}'`
  - `curl -XPOST localhost:3200/api/transport -H 'content-type: application/json' -d '{"city":"bengaluru","fromLandmarkId":"blr_airport","toLandmarkId":"indiranagar","departAt":"22:00"}'`
- **Open schema proposals** (need a `schema:` PR reviewed by A and affected owners). Don't change these silently:
  - 8-1 `Itinerary.partySize` and `Itinerary.safety`, so rebudget stops inferring party size and stops hard-coding `safety:"high"`/`balanced` in `alternatives.ts`.
  - 8-2 `Leg.costEstimated`, so the UI stops guessing "~₹ est." by mode in `Itinerary.tsx:52`.
  - 8-3 per-leg alternatives (or a stable option menu), so the UI can show swaps without re-scoring.
  - 8-4 `.max()` caps on `Itinerary.items` / `legs` and `.min(0)` on costs (see 1-5).
- **Fallback-path testing:** this sandbox can't reach providers, OSRM, Open-Meteo or tiles. Anything that calls out must be tested on a Vercel preview or a laptop with network, and the PR must say which path was tested.
