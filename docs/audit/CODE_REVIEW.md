# SmartJourney AI: code review (13 Dec 2026)

**Commit reviewed:** `edf5ff0` (origin/main, after PRs #4 to #7). Detached checkout at `scratchpad/wt-review`. Nothing tracked was modified.
**Method:**
- Read every file in `src/`, `data/fixtures/`, the seed loaders and the config.
- Read AGENTS, PROJECT_REVIEW, INTERFACES, ARCHITECTURE, TASKS, README and DEMO_AND_PITCH.
- Read the AI SDK provider sources in `node_modules/@ai-sdk/{google,groq,openai}`.
- Ran the baseline.
- Ran probe tests from `scratchpad/audit/review/tests/*.test.ts` with an external vitest config (`audit/review/vitest.audit.config.ts`), output in `audit/review/probe.out`.

**Baseline:** `pnpm typecheck && pnpm lint && pnpm test` passes: **20 files, 148 tests** (it was 16/123 at the last review).

**Limits:** no LLM key, and no live OSRM, Open-Meteo or tiles. Provider behaviour is read from SDK source only and is marked PLAUSIBLE where it depends on the remote API.

---

## 1. Summary

PRs #4 to #7 fixed real problems:
- The timeout budget now uses one shared deadline.
- The plan keeps its original snapshot and has stale-response guards.
- The planner schedules stops after arrival and travel time.
- DEMO_MODE skips the network and replays parse fixtures.
- The Match split is recomputed after a block.
- The totals card says "Total for N people".

The core math (fares, split, totals, matcher filters) is correct and well tested.

The biggest remaining problems:
1. **The night-safety toggle does nothing.** The UI promises behaviour the scorer doesn't have (R-01).
2. **Plan and rebudget price the same leg differently** once the in-memory OSRM memo is warm. This gives phantom swaps such as "Auto → Auto saves ₹62", and the same plan costs a different amount on different instances (R-02).
3. **Rebudget is still unauthenticated input with no limits** (R-03).
4. **LLM free text (plan `note`) reaches the UI unvalidated** (R-04).
5. **The Groq default model is likely to reject strict JSON schema** (R-05, PLAUSIBLE).
6. **The hero prompt and the demo script still don't match the app** (R-06).

Not deployed (T02) is still the top project risk. It is outside code review.

---

## 2. Findings

Severity: **P0** blocks the demo · **P1** fix before submission · **P2** polish. Verdict: CONFIRMED (code read, and reproduced where noted) / PLAUSIBLE.

| ID | Sev | Category | File:line | What's wrong | Failure scenario (verified) | Suggested fix | Owner |
|---|---|---|---|---|---|---|---|
| R-01 | P1 | correctness / honesty | `features/transport/scorer.ts:64,388`; copy in `components/move/MoveView.tsx:134`, `components/plan/ConstraintChips.tsx:59-68`, `app/page.tsx:16,82` | `safety` only doubles `wSafety`. The penalty it multiplies (`nightWalk + nightBus`) is non-zero only at night, and at night the weight is already doubled by `isNight`. So `safety:"high"` vs `"standard"` never changes the ranking. Rebudget hard-codes `safety:"high"` (`alternatives.ts:40`) and applies the night rule regardless. | Probe over all 32×31 landmark pairs × 5 times × 5 preferences: **6 of 24,800** rankings differ, all rounding ties. The Move toggle hint says "Shorter walks and no late buses after dark", and the landing page says "avoids long walks and empty bus stops". At 22:00 the hero leg still recommends **Airport bus + auto**, with safety on or off. | Either make it real (e.g. with `safety=high` at night, exclude walk segments > 500 m and multiply `nightBus`; then add a test that the flag changes the ranking), or reword all the copy to "Night rules apply automatically after 21:00: long walks and late buses rank lower" and drop the toggles. | C (scorer) + B (copy) |
| R-02 | P1 | correctness | `lib/geo/route.ts:63-65` (memo read even when `network:false`); `features/planner/alternatives.ts:47-52` (cache → haversine only, no memo); `features/planner/rebudget.ts:79-80,94,129` | Plan legs come from `compareLeg(network:false)`, which reads the OSRM in-memory memo. Rebudget alternatives skip the memo. The same `optionId` therefore has two prices, and the greedy step treats the memo-vs-haversine difference as a saving. | Reproduced (`tests/memo.test.ts`, OSRM mocked). Cold plan **₹2,861**, then after `/api/transport` calls on the same instance **₹3,003**. Rebudget to total − 1 gives the diff **"Auto (meter) → Auto (meter) −₹62"**. Upgrades are priced off the haversine distances. The DiffBanner shows a fake swap and the totals depend on which serverless instance answers. | Use one sync offline lookup for both: committed cache, then haversine, never the memo, when `network:false`. Better still, expose `compareLegOffline()` from transport and use it in both places. In rebudget, skip alternatives whose `optionId === leg.chosenOptionId`. Add a test that plan leg cost equals the alternative with the same id. | C (geo + algo) + A |
| R-03 | P1 | security / abuse | `app/api/plan/rebudget/route.ts:9-13`; `lib/schemas/itinerary.ts:52-53,43` | Still no `rateLimited()`, no caps on `items`/`legs`, and client `costInr`/`estCostInr` are trusted (PROJECT_REVIEW 1-5). | Re-verified: one leg `costInr:-5000` gives `totalInr:-2139, feasible:true`. A large body runs `scoreLeg` per leg × up to 200 greedy steps with no limit. | Add `rateLimited(req,"rebudget")`. Add route-level guards (≤ 60 items/legs, costs ≥ 0, known landmark IDs; reject otherwise). Re-price each chosen option server-side from `defaultAlternatives` instead of trusting `leg.costInr`. | A |
| R-04 | P1 | AI policy (rule 4/12) | `features/planner/plan.ts:83` | LLM `note` is copied to the itinerary after only `.slice(0,200)`. It is not checked for numbers or banned words. PROJECT_REVIEW §3 says "the LLM never returns a number that reaches the UI", and this path breaks that. | With a live model, a note like "Entry ~₹50, opens 6 am, safe at night" is shown verbatim in `ItemRow`. The code path is CONFIRMED; the model output is PLAUSIBLE. | Drop notes containing digits or `safe/verified/guarantee` (reuse `makeValidator([])`), or drop LLM notes entirely. | A |
| R-05 | P1 | contracts / provider compat | `lib/ai/providers.ts:139-141`; `@ai-sdk/groq` sends `response_format: json_schema, strict:true` by default (`dist/index.js:429-434,699-705`) | The default Groq model `llama-3.3-70b-versatile` has `jsonSchema:"unknown"` in the SDK table. Groq documents strict json_schema only for some models. A 400 is non-retryable (`client.ts:14-15`), so the call silently drops to the fallback. The schema also carries `pattern` (HHMM) and ±2^53 `minimum/maximum` on every int (`LlmItineraryItem.day/order`), which Gemini's `responseJsonSchema` may reject. | PLAUSIBLE: with only `GROQ_API_KEY` set, `/api/parse` and `/api/plan` would always return `source:"fallback"`, and "Read by AI" would never show. | In the live smoke test (PROJECT_REVIEW 0-4) check `source:"live"` per provider. If Groq fails, pass `providerOptions.groq.structuredOutputs=false` (json_object plus our own `safeParse`) or switch the default to a model with json_schema support. Bound ints (`day` 1–7, `order` 0–20) in a `schema:` PR. | A |
| R-06 | P1 | demo / docs drift | `components/PromptBox.tsx:6-9`; `features/planner/parse.ts:22-27`; `docs/DEMO_AND_PITCH.md §1–2`; `docs/TASKS.md` T26 | The hero prompt chips still lack the airport leg. The script still promises ₹3,000 → ₹1,800, five options, "₹650 → ₹217 each" and "cheaper than the bus". | Probe (fallback mode): airport plan **₹3,189**; rebudget floor **₹2,925** (₹2,600 and ₹1,800 both infeasible); hero leg has **3 options** (bus+auto ₹328 / auto ₹930 / cab ₹588–1,937); split ₹147–485 each, and the UI says "range includes the solo estimate", not "cheaper". | Add `"Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye"` (already fixture #3) to `HERO_PROMPTS` and as a few-shot. Rewrite the script with the probe numbers, or demo ₹3,000 → ₹2,900/₹3,000 → ₹4,000. | D + B (+A few-shot) |
| R-07 | P2 | security / cost | `lib/schemas/constraints.ts:12-13,24`; `features/planner/plan.ts:103-105` | `/api/plan` accepts client-edited `Constraints`. `interests` holds up to 6 strings of any length and goes straight into the LLM prompt. `originText` and `destinationText` are unbounded too. | 6 × 100 KB interest strings mean one call costs about 150k tokens. At 60 calls per 10 min per IP that is a cost-amplification and prompt-injection channel. Output is still ID-constrained, but notes (R-04) are not. | Route-level: keep only known tags (or ≤ 32 chars each) before `buildPlan`. Long-term `schema:` PR with `.max()`. | A |
| R-08 | P2 | reliability | `lib/geo/osrm.ts:63-68`; `features/transport/index.ts:31-41` | Any non-`Ok` OSRM response, including `NoRoute` for user-supplied coordinates, sets a global 60 s cool-down. There is still no distance or city-bounds check (2-1). | One `/api/transport` call per minute with unroutable `from`/`to` coordinates (sea, another continent) keeps OSRM off for every user on that instance. Bengaluru → Delhi still gives auto ₹42k. | Cool down only on network/5xx/timeout, not on `NoRoute`/4xx. Reject coordinates > 80 km apart or outside the city bbox with 400. | C |
| R-09 | P2 | contract semantics | `features/planner/totals.ts:15-17`; `rebudget.ts:146-147`; ARCHITECTURE §3.4 | `feasible`/`withinBudget` allow 10 % overage, but §3.4 says `feasible=false` when not within budget. The lowering loop targets the exact budget. | Budget ₹1,800, result ₹1,950 gives `feasible:true` and no "Even with…" warning. The UI (`budget.ts`) correctly shows "₹150 over", but API consumers and the warnings disagree. | Document the 1.1× rule in ARCHITECTURE/INTERFACES, or set `feasible = total ≤ budget` and keep `withinBudget` tolerant. | A |
| R-10 | P2 | correctness | `features/planner/totals.ts:21-25`; `rebudget.ts:73` | `inferPartySize` gets party = 1 when per-head activity cost is 0, so alternatives are priced for 1 person while legs are priced for the whole group. | Reproduced: party-3 plan with zero-cost items, rebudget → "Metro + walk → Metro + walk −₹100" and several fake savings. Only reachable with tampered input or a city without a stay seed. | Schema proposal 8-1 (`Itinerary.partySize`). Until then, refuse to rebudget when inference is ambiguous. | A |
| R-11 | P2 | AI validator | `features/transport/reason.ts:12,17` | BANNED misses bare "safe"/"safest" (2-4 still open). The number check is set-membership only, so a number attached to the wrong mode passes. | `makeValidator(facts)` accepts "Airport bus + auto is safe and cheapest at ₹328 est." and "Cab costs ₹328 and takes 93 min." (cab is ₹588–1,937 / 60 min). | Add `\bsaf(e|est|ety)\b`. Require each ₹/min number to appear in a fact that also contains the mode label mentioned in the same sentence, or have the LLM pick a template ID. | C |
| R-12 | P2 | honesty copy (rule 12) | `features/planner/rebudget.ts:63,153`; `components/match/CompanionCard.tsx:98`; `components/match/MatchView.tsx:233` | "Night-safe option kept…" and "cheapest night-safe legs" claim safety. "Thanks — reports are reviewed. (Demo: nothing is sent.)" contradicts itself. "Others see your first name and college": the user never enters either. | Shown in the DiffBanner reason, plan warnings and Match. | "Kept options without long walks or buses after 21:00". "Demo: reports are not sent." "In the real app others would see only a first name and college." | A (rebudget) + B |
| R-13 | P2 | labels (rule 12) | `components/plan/Itinerary.tsx:52`; `components/move/OptionCard.tsx:45,83` | Plan leg rows show `~₹ est.` only for cab/bus. Metro slabs 6–25 km are estimated, and auto/metro distance is a haversine estimate. OptionCard shows a green "tariff" badge for auto and walk on straight-line distance, and raw source IDs (2-8). | The hero plan shows "Auto (meter) ₹131" with no est. label, though distance is haversine × 1.35. | Schema 8-2 `Leg.costEstimated` (or derive from `routingSource`). Badge "tariff · est. distance" when routing is haversine. Map source IDs to names. | B + C |
| R-14 | P2 | rate limit | `lib/http/ratelimit.ts:6-7,13` | The limit is `NaN` if the env var is malformed, so nothing is limited. `hits.clear()` at 5,000 keys lets rotating spoofed `x-forwarded-for` values (off-Vercel) reset every bucket. Rebudget isn't covered (R-03). | `RATE_LIMIT_PER_10MIN=60/10min` gives `NaN`, and `arr.length > NaN` is always false. | `Number.isFinite(limit) ? limit : 60`. Evict the oldest keys instead of clearing. Document "trusts Vercel XFF only". | A |
| R-15 | P2 | UI consistency | `components/move/MoveView.tsx:203` vs `scorer.ts:56` | Rain badge turns red at ≥ 50 %; the scorer penalises at > 60 % (2-6, open). | 55 % shows red but the ranking is unchanged. | Use > 60. | B |
| R-16 | P2 | parser | `features/planner/fallback.ts:206-208` + budget/route parsers | Still misses "2000 mein", "3k each" (×party), and "I land at … airport" as origin. Women-only fires on any "girl"/"women" mention. | Probe: "Delhi 2 din ghumna hai 2000 mein" → budget null. "…3k each, 2 of us" → 3000 total, origin null. "I am a girl travelling alone" → `womenOnlyCompanions:true`. | Add regexes and tests (T35). Require "only"/"sirf"/"ke saath" context for women-only. | A |
| R-17 | P2 | accessibility | `app/globals.css:19-22` tokens; `LegPicker.tsx:6,65`; `PlanSummary.tsx:127-145` | Small text contrast: `text-leaf` on `leaf-soft` is **3.84:1**, `text-signal` on `signal-soft` **4.23:1** (< 4.5). Selects and inputs use `focus:outline-none` with only a border-colour change. The budget range has no `aria-valuetext`. Match results aren't announced (no live region). | Badges like "₹X under budget", DiffBanner savings, ErrorState titles. | Darken leaf/signal text tokens. Add a visible focus ring. `aria-valuetext={formatInr(value)}`. Add `role="status"` on the results count. | B |
| R-18 | P2 | UI state | `components/plan/PlanSummary.tsx:108-116`; `PlanView.tsx:192` | The slider `value` may not be a multiple of `step` (budget ₹3,050, step 100). The browser snaps, and pointer-up commits the snapped value. | A click without a drag can fire a rebudget to ₹3,100 (PLAUSIBLE). | Snap `base` to `step` for the slider, or compare the snapped value with `orig.sliderValue`. | B |
| R-19 | P2 | planner UX | `features/planner/template.ts:46-48`; `plan.ts:187-199` | Any `departAt ≥ 17:00` arrival is placed "the evening before day 1". An A→B prompt (`days:1`, fixture #2 "Airport to Indiranagar hostel at 10 pm…") produces a full sightseeing day on /plan. Tight-budget days have no evening item (2-9 partial). | Probe: 18:00 arrival with days = 1 gives 4 activities the next day. | Decide as a team. For route-only constraints, return just the transfer (or redirect to /move). | A |
| R-20 | P2 | reliability | `lib/geo/osrm.ts:29-32,49` | The slot is reserved before the `wait > 2000` rejection, so `nextSlot` drifts under bursts (2-2, open). | A burst of 5 plan legs plus Move calls means later calls are rejected for seconds even after the server has recovered. | Advance `nextSlot` only when the call proceeds. | C |
| R-21 | P2 | security | `next.config.ts` | No security headers (2-12, open). | — | `headers()` with `X-Frame-Options/frame-ancestors`, `Referrer-Policy`, `X-Content-Type-Options`, plus a basic CSP allowing OSM tiles. | A |
| R-22 | P2 | duplication | `features/planner/totals.ts:33` vs `transport/time.ts:36`; `matcher/filters.ts:107` | `isNight` is hard-coded to 21:00 instead of the seed `nightPenaltyWindow`. There is a second haversine. Planner `slotForTime` boundaries (7/11/16/20) differ from the tariff traffic slots (8/11/17/21) (2-13). | Changing the seed night window desyncs rebudget's night rule and the planner warning. | Reuse `transport/time.isNight(city, …)` and `lib/geo/haversine`. | A/C/D |
| R-23 | P2 | tests | — | Missing: a test that `safety` changes the ranking (would have caught R-01); plan-cost == rebudget-alternative-cost (R-02); rebudget route guards; hero-number snapshot for the script (2-15); UI tests; §4.5 #2 (Delhi, deferred). | — | Add these as small vitest cases; mock `fetch` as `client.test.ts` does. | A/B/C |
| R-24 | P2 | docs / process | `docs/TASKS.md`; `docs/INTERFACES.md`; `README.md:24,63-72,104,148`; ARCHITECTURE §4.3 | PRs #4–#7 didn't update TASKS (rule 11): T24/T37 are still `[ ]` though partly done, and T38 isn't `[~]`. T16 says "no keys → fixture" (false: fixtures are DEMO_MODE-only, parse-only). INTERFACES says `maxDuration=30` (plan is 60) and "planner uses compareLeg" (alternatives bypass it). README tree lists `api/geocode`, `scripts/`, ORS/geocode, and "OSRM live with committed cache" (cache is empty). README attributions list unused services. ARCHITECTURE says nightBus 0.5 (airport bus seed 0.2). | — | One `docs:` PR (D, with A for INTERFACES). | D / A |

---

## 3. Status of PROJECT_REVIEW items

| # | Item | Status | Evidence |
|---|---|---|---|
| 0-1 | Not deployed | **STILL OPEN** | T02 `[ ]`; README "Live demo: _TBD_" |
| 0-2 | Hero prompt has no airport leg | **PARTIAL** | Airport prompt added as fixture #3 (`data/fixtures/parse.json`), but `HERO_PROMPTS` and the few-shot are unchanged (R-06) |
| 0-3 | Demo script numbers wrong | **STILL OPEN** | DEMO_AND_PITCH unchanged; current numbers in R-06 |
| 0-4 | Live LLM never run | **STILL OPEN** | Only mocked-fetch adapter tests (`client.test.ts`); provider-compat risk in R-05 |
| 1-1 | Timeout budget > maxDuration | **FIXED** | `client.ts:24-63` uses one deadline (18 s structured / 12 s reason) split across providers; plan client timeout is 60 s (`PlanView.tsx:189`); test "bounds stalled providers" |
| 1-2 | DEMO_MODE / fixtures | **PARTIAL** | Parse fixtures plus network-free transport and match in DEMO_MODE (`demo.test.ts`). No plan/transport fixtures; TASKS T24/T37 not updated |
| 1-3 | Plan ↔ Move inconsistency, memo leak | **STILL OPEN** (worse: R-02) | Compare link still only from/to/at (`Itinerary.tsx:42`); memo read offline (`route.ts:64`); cache empty |
| 1-4 | Night-safety plan warning wording | **FIXED** | `plan.ts:246`: "…receive a ranking penalty. They may still appear…" (other copy is still wrong: R-01) |
| 1-5 | Rebudget no rate limit / caps / trusts costs | **STILL OPEN** | R-03 (re-verified −₹2,139 feasible) |
| 1-6 | Split assumes all ride; marginal claim | **PARTIAL** | UI recomputes after a block and compares per-head **max** with honest wording (`MatchView.tsx:31-36,131-141`). Server `cheaperThanSolo` still uses the midpoint (`split.ts:34`); no 2/3/4-rider view |
| 1-7 | "Per person" label | **FIXED** | `PlanSummary.tsx:39-43` "Total for N people" |
| 1-8 | TASKS `[x]` with prod acceptance | **STILL OPEN** | Unchanged |
| 1-9 | Hero data unverified | **STILL OPEN** | Seed unchanged |
| 2-1 | No distance cap | **STILL OPEN** | R-08 |
| 2-2 | OSRM slot drift | **STILL OPEN** | R-20 |
| 2-3 | In-memory limiter / XFF | **STILL OPEN** (accepted) | R-14 adds NaN/clear issues |
| 2-4 | Reason validator allows "safe" | **STILL OPEN** | R-11 (verified) |
| 2-5 | Safety toggle no effect at night | **STILL OPEN, and broader**: no effect at any time | R-01 |
| 2-6 | Rain badge 50 vs 60 | **STILL OPEN** | R-15 |
| 2-7 | OSM tiles, straight line | **STILL OPEN** (acceptable) | `LegMapInner.tsx:36` |
| 2-8 | Raw source IDs; auto "tariff" badge | **STILL OPEN** | R-13 |
| 2-9 | Itinerary UX (morning check-in after 22:00 etc.) | **PARTIAL** | Check-in now `late_night` with "Estimated arrival 23:33 on the evening before day 1"; tight days still lack an evening item; 21:00 dinner unchanged |
| 2-10 | Fallback parser misses | **STILL OPEN** | R-16 |
| 2-11 | Slider doesn't restore original | **FIXED** | `PlanView.tsx:236-284` always rebudgets from the `original` snapshot and restores it locally |
| 2-12 | Security headers | **STILL OPEN** | R-21 |
| 2-13 | Duplicated helpers | **STILL OPEN** | R-22 |
| 2-14 | Delhi enum without seed | **STILL OPEN** (accepted) | — |
| 2-15 | Test gaps | **PARTIAL** | Added `client.test.ts`, `demo.test.ts` (route handlers), `chronology.test.ts`, `budget.test.ts`; still no UI, hero-snapshot or safety-effect tests (R-23) |
| §8 | Doc/code drift table | **MOSTLY OPEN** | R-24 |

---

## 4. Verified OK (important things that are correct)

- **Timeouts and fallbacks.**
  - `runWithFallback` shares one deadline across retries and providers. It races the abort, so a provider that ignores the signal can't hold the route. Validation failures retry with a repair prompt, and 4xx moves to the next provider.
  - Worst cases: parse ≈ 18 s (< 30 s); transport ≈ 6 s routing/weather in parallel + 12 s reason (< 30 s); match runs its 3 "why" calls in parallel (≤ 12 s); plan 18 s + offline legs (< 60 s server and client).
  - OSRM has a 4 s timeout, weather 3 s, and both have cool-downs.
- **DEMO_MODE.**
  - `providerChain()` is empty, so health shows `provider:null`.
  - The AI cache is bypassed, transport and match run with no network and no LLM, and parse fixtures match on an NFKC/lowercase/whitespace-normalised hash and honour a city mismatch.
  - `demo.test.ts` asserts that `fetch` is never called.
- **AI cache.** The key is `[kind, feature, system, prompt]`. There is no cross-feature collision, and cached objects are never mutated by callers (`parseRequest` spreads and `finalizeDraft` copies), so no cross-user poisoning was found.
- **Matcher.**
  - Hard filters run before scoring: same city, discoverable, both 18+, user and candidate `sameGenderOnly` honoured symmetrically, ±window with a midnight wrap (`time.ts:9-11`), both ends within 2 km.
  - The LLM "why" receives only shared interests, budget bands, styles and minutes apart (no names, colleges or IDs). Its validator bans "safe/verified" and any number except `minutesApart`.
- **Split math.** Riders = 1 + companions, capped by capacity (cab 4, auto 3). Per-head uses `Math.ceil` and fares use `Math.round`, as AGENTS requires.
- **Fares, time and CO2.**
  - Auto night ×1.5 over 22:00–05:00 (wrapping window); metro slab lookup; bus cap; cab band with surge ≤ 2.0; ARCHITECTURE §4.5 tests 1, 3, 4, 5–10 present and green.
  - CO2 for auto/cab is per vehicle and for transit per passenger.
  - Totals are integer and whole-group, and the label is now correct.
- **Scheduling (PR #5).**
  - The late-arrival transfer is placed the evening before day 1, and later stops wait for arrival plus visit duration.
  - Missed stops are excluded from totals with a warning. A failed stay transfer stops the plan and warns "totals are partial".
  - A return after midnight is labelled. The chronology tests cover these cases.
- **Plan UI (PR #4).** Sequence-number stale guards and AbortController on every request; the original snapshot is restored without a round-trip; the slider snaps back on error; budget status uses the exact budget, not the 1.1× tolerance.
- **Match UI (PR #7).** The split is recomputed client-side from the server fare band after a block, and the share text is versioned against stale async results.
- **Server boundaries.**
  - `server-only` is on `lib/ai/*`, and there is no `NEXT_PUBLIC_` anywhere.
  - Leaflet is only imported in `LegMapInner`, which is loaded with `next/dynamic({ssr:false})`.
  - `OSRM_BASE_URL` comes only from env, and coordinates are Zod numbers, so there is no SSRF via request input.
  - Error bodies are generic, and logs are truncated and never log user text.
  - Seed JSON is imported statically and Zod-validated lazily.
- **Attribution and labels.** The footer credits OSM (routing and tiles) and Open-Meteo CC BY 4.0, and says "est. traffic, not live". The Match page says "Demo data — fictional". The Move recommendation shows "~est.".

---

## 5. Probe artefacts

- `audit/review/probe.out`: safety-toggle sweep, hero plan items/legs/rebudget (₹2,600 / ₹1,800 / ₹4,000), tamper and party-inference cases, and 16:00 / 02:30 / 18:00 arrival schedules.
- `audit/review/tests/memo.test.ts`: R-02 reproduction (mocked OSRM).
- `audit/review/tests/hero2.test.ts`: hero leg options, validator acceptance cases (R-11), split for 1/2/3 companions.
- `audit/review/tests/parse.test.ts`: fallback-parser misses (R-16).
- Run with: `cd wt-review && pnpm exec vitest run --config ../audit/review/vitest.audit.config.ts --silent=false`
