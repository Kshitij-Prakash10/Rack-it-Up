# SmartJourney AI test report (13 Dec 2026)

**Tester:** Claude Code (tester role). **Commit:** `edf5ff0` (origin/main, detached; PRs #4–#7 included). **Checkout:** `/tmp/claude-0/s/584397480961/scratchpad/wt-test`. No tracked files were changed. Nothing was committed.
**All artifacts:** `/tmp/claude-0/s/584397480961/scratchpad/audit/test/`: `api.mjs` + `api-3221.json`/`.txt` (96 API calls, 277 checks), `drill.sh` + `drill-*.txt`, `mock.mjs` (a local provider that hangs or returns 500), `ui.cjs` + `ui-desktop.json`, `ui-mobile.json`, `ui-*.txt`, `shots/*.png` (28 screenshots), and server logs.

## 1. Environment

- Node 22.23.5, pnpm 10.28.0, Next 16.5.1 (Turbopack), Playwright (global) + Chromium.
- The sandbox blocks the LLM providers, OSRM, Open-Meteo and OSM tiles, so **only fallback paths ran**. Live AI, OSRM, weather and tiles were not tested and are **unverified**.
- Servers:
  - :3221: production build with `DEMO_MODE=false`, no key, `RATE_LIMIT_PER_10MIN=100000`.
  - :3222 ran in four configurations, one after another:
    - (a) `GROQ_API_KEY=dummy` + dead `OSRM_BASE_URL`;
    - (b) `OPENAI_API_KEY=dummy` + `OPENAI_BASE_URL` and `OSRM_BASE_URL` pointed at a local server that hangs;
    - (c) primary openai pointed at a local server that returns 500, with groq (dummy key) as the fallback provider;
    - (d) `DEMO_MODE=true` + `RATE_LIMIT_PER_10MIN=5`.

## 2. Commands

| Command | Result |
|---|---|
| `pnpm typecheck` | pass |
| `pnpm lint` | pass, 0 warnings |
| `pnpm test` | **20 files, 148 tests, all pass** (1.6 s). Vite warns about CJS/ESM config loading (harmless) |
| `pnpm build` | pass. 13 routes; `/` and `/icon.svg` are static, the rest dynamic. No warnings |

## 3. API results (summary)

- **Happy paths:** every route answered with 200 and a correct schema.
- **Bad input:** gives 400 with `{error:{code,message},fallbackUsed}`. Codes seen: `bad_json`, `invalid_request`, `invalid_leg`, `unknown_landmark`.
- **Latency:** offline responses take 2–60 ms.
- **Consistency checks that passed:**
  - Plans: transport total = sum of legs; total = activities + transport; CO2 = sum of legs; CO2 ≤ all-cab CO2. Legs are never negative.
  - Transport: ranks sorted by score; rank 1 = `recommendedId`; min ≤ max; CO2 ≥ 0.
  - Match: per-head = ceil(band / riders); companions sorted by score; all inside the window; the midnight wrap works (00:05 matches 23:55 and 00:10).
- **The six failed checks** are all explained by findings T-03, T-07, T-11 and T-12 (and plan chronology by design, see T-09).

Key hero numbers (fallback, straight-line distance), unchanged from the earlier review:
- **Priya plan:** ₹2,861.
- **Airport plan:** ₹3,189. The UI now says "₹189 over budget"; the API still returns `withinBudget:true`.
- **Rebudget:** ₹2,600 → saves ₹264, floor ₹2,597 (Priya) and ₹2,925 (airport). ₹1,800 is infeasible and the banner says so honestly.
- **Hero leg:** 3 options. Bus + auto ₹328 / 93 min; Auto ₹930 / 74 min; Cab ₹588–1,937 / 60 min.
- **Split** (women-only, cab, 4 riders): ₹147–485 each.

## 4. Fallback / env drills

| Drill | Result |
|---|---|
| No key, `DEMO_MODE=false` | parse `source:"fallback"`, plan `fallback`, reasons `template`. `/api/health` `provider:null` |
| `GROQ_API_KEY=dummy` (proxy refuses at once) | health shows `groq:llama-3.3-70b-versatile`. Every route falls back in 11–65 ms |
| Provider **hangs** (local server, default budgets) | parse **18.0 s**, plan **18.0 s**, transport **16.0 s** (OSRM 4 s timeout + 12 s reason budget), match **12.0 s**. All are under `maxDuration` (30/60) and the client timeouts (35/60 s). Results are correct fallbacks. **Failures are not cached and there is no cool-down**, so every request pays the full 12–18 s again (see T-04) |
| Provider returns 500, with a fallback provider | retried once (18 calls logged for 9 AI calls), then the fallback provider, then rule-based. Total 16–89 ms |
| OSRM dead host / hanging host | `routingSource:"haversine"`. The hanging host costs 4 s once, then the 60 s cool-down skips it |
| `DEMO_MODE=true` | Priya prompt `source:"fixture"`. Unknown prompt `fallback`. The AI is never called even with a key set (`provider:null`). Plan stays `source:"fallback"` and the UI shows "AI offline — rule-based mode" (T-14) |
| Rate limit (5 / 10 min) | 6th call → **429** `{"error":{"code":"rate_limited",...},"fallbackUsed":false}`. Invalid (400) requests also count. **Changing `x-forwarded-for` bypasses it**. No `Retry-After` header. `/api/plan/rebudget` is **never limited** (8/8 → 200) |
| `/api/health` | reflects provider, fallback and demoMode correctly. `envPresent.DEMO_MODE` is `true` even when `DEMO_MODE=false` (it only checks the variable exists; minor) |

## 5. Browser (Playwright, production build, :3221)

- **Desktop 1280×900 and mobile 390×844:**
  - The full journey completed: landing → chip → /plan → edit chips + Update plan → airport prompt → slider by keyboard (4× ArrowLeft → ₹2,600) → slider by pointer (→ ₹1,700) → back to ₹3,000 restores the original → Compare → /move (5 preferences, swap, 09:00, same from/to error) → "Find someone to split" → /match (request, report, share = "Demo estimate copied.", block, block all, man + auto).
  - **0 page errors.** Console errors are only blocked OSM tiles (`ERR_TUNNEL_CONNECTION_FAILED`), an expected 400 for the bad-param test, and the 404 test.
  - **No horizontal overflow** on any page (scrollWidth = innerWidth on both viewports).
  - The map container renders without crashing (tiles are blocked).
  - The Compare link carries the right `from/to/at`. The split card updates after a block (4 riders ₹147–485 → 3 riders ₹196–646).
  - Tabbing the landing page shows a 3 px outline on every element.
- **Screenshots:** `shots/{desktop,mobile}-01…14-*.png`.

## 6. Findings

| ID | Sev | Area | Repro | Expected | Actual | Evidence | Suspected file |
|---|---|---|---|---|---|---|---|
| T-01 | **P0** | Demo story | Click the first landing chip (Priya prompt) | Plan includes the Airport → Indiranagar leg (hero step 2) | No airport leg. The chip is still `Kal Bangalore ghoomna hai…`. The airport version only works if typed by hand. The LLM few-shot still has a null origin for this prompt | `shots/desktop-02-plan-priya.png`, `parse:priya` | `src/components/PromptBox.tsx:7`, `src/features/planner/parse.ts:23` |
| T-02 | **P0** | Demo script | Compare DEMO_AND_PITCH §1–2 with the app | Script numbers match the app | Doc still promises ₹3,000→₹1,800 swaps (infeasible: floor ₹2,597/₹2,925), "five options" (3 on the hero leg), "₹650 → ~₹217 each" (actual ₹147–485). Not updated since the review | `rebudget:air-1800`, `docs/DEMO_AND_PITCH.md:19,20,36` | docs (D) |
| T-03 | P1 | Copy vs behaviour | /move Airport→Indiranagar 22:00, Night-safety ON | Toggle hint matches what is recommended | Hint says "Shorter walks and **no late buses after dark**", but "Our pick" is **Airport bus + auto** with a "Night bus" badge. The plan warning was fixed (now "buses receive a ranking penalty"); Move was not. The toggle also changes nothing at 22:00 (identical scores standard vs high) | `shots/mobile-07-move.png`; `transport:hero-balanced-standard` vs `-high` | `src/components/move/MoveView.tsx` Toggle hint; `scorer.ts` |
| T-04 | P1 | AI reliability | Key set; provider hangs or is slow | After one timeout, skip the AI for a while (like the OSRM cool-down) | Every request waits the full budget again: parse 18 s, plan 18 s, transport 16 s, match 12 s (3 parallel "why" calls). Through the UI: about 36 s for parse + plan, then 16 s on Move. Bounded, but bad for a live demo | `drill-3222-hang.txt` | `src/lib/ai/client.ts` `runWithFallback` (no failure memo) |
| T-05 | P1 | Rebudget security | POST `/api/plan/rebudget` with a 30,000-leg itinerary; with `costInr:-5000` + unknown landmark; 8 calls at rate limit 5 | 413/400 and a limit | 200 in 1.6 s; `totalInr:-2193, feasible:true`; never rate-limited. `co2AllCabG` is trusted from the client (5,000-leg case: `co2g` 1,141,400 > `co2AllCabG` 4,712) | `rebudget:30000legs`, `rebudget:negativeCost+unknownLm`, `drill-3222-demomode-ratelimit.txt` | `src/app/api/plan/rebudget/route.ts` |
| T-06 | P1 | Plan ↔ Move | Plan with party 6 or preference cheapest → Compare | Move opens with the same party, preference and safety | URL carries only `from/to/at`. Move uses party 1, balanced, safety high, so fares differ from the plan row (e.g. a ₹300 metro leg for 6 people shows ₹50). The routing cache is still empty (`routes: {}`) | `Itinerary.tsx:42`, `data/cache/osrm/bengaluru.json` | `src/components/plan/Itinerary.tsx:42`, `MoveView.tsx` |
| T-07 | P2 | Match split | /match, vehicle Auto | Shown companions = riders − 1 | 3 companions listed but the split is "for 3 riders" (capacity 3 = you + 2). "Splitting costs less across the estimated range" rests on ₹310 vs ₹328 (₹18) | `shots/mobile-12-match-man-auto.png`, `match:auto` | `src/features/matcher/split.ts:18`, `index.ts` TOP_N |
| T-08 | P2 | Match API vs UI | `match:woman-sgo` | API and UI agree | API `cheaperThanSolo:true` (midpoint ₹316 < ₹328); UI says "The range includes the solo estimate". Riders still assumes all top-3 come | `api-3221.json` | `split.ts:31` |
| T-09 | P2 | Plan UX | Airport prompt at 22:00 | Arrival evening clearly separated | "Day 1" starts with Night arrival 22:00, then the 09:30 Morning leg. The note "the evening before day 1" explains it, but the heading reads as one day running backwards (API leg times 22:00 → 09:30 within day 1). Hostel nights charged = days (2), while the guest sleeps there 3 nights (evening before + day 1 + day 2) [needs product decision] | `shots/desktop-04-plan-airport.png` | `src/features/planner/plan.ts`, `Itinerary.tsx` |
| T-10 | P2 | Label honesty | Plan leg rows | Estimated fares marked "~₹ est." | Only cab/bus rows show the badge. Metro (interpolated slabs, `costEstimated:true` in transport) and autos on straight-line distance show none. Move shows "tariff" on an Auto whose distance is a straight-line estimate | `shots/desktop-04-plan-airport.png` (Metro + walk ₹50, no badge) | `Itinerary.tsx:50`, `OptionCard.tsx` |
| T-11 | P2 | Transport input | `from`/`to` coordinates BLR→Delhi; same from/to | 400 / "same place" | Auto ₹42,277, 8,056 min, reason quotes these. Same landmark gives "Walk, free, 0 min". `/api/match` same from/to: cab ₹50–200, solo "Walk ₹0" | `transport:latlon-delhi`, `transport:same`, `match:sameOD` | `src/features/transport/index.ts` |
| T-12 | P2 | Reason text | Move pref Safest / Greenest | Reason reflects the chosen preference | Safest → "Cab (app) is the **fastest** option"; Greenest → "…the **cheapest** option". At 22:00 Majestic→MG Road: "After dark we skip the **4932 m** walk" (the walk was excluded for being over 3 km, and the distance is raw metres) | `transport:hero-safest-*`, `transport:majestic-mg-22` | `src/features/transport/reason.ts` |
| T-13 | P2 | Fallback parser | parse inputs | — | "I land at Bangalore airport at 9:40 pm…" → origin null (destination and 21:40 OK); "2000 mein" → budget null; "3 friends, 3k each" → partySize 4, budget 3,000 (not per-person × 4); Devanagari "…बजट 3000, रात को सुरक्षित…" → budget null, safety standard; nonsense → silent default (Bengaluru, 2 days) | `parse:*` in `api-3221.json` | `src/features/planner/fallback.ts` |
| T-14 | P2 | DEMO_MODE badge | `DEMO_MODE=true`, run the Priya prompt | Badge says demo/cached mode | parse `fixture` → badge "AI offline — rule-based mode" with tooltip "The AI model didn't answer". Plan `source` stays `fallback` (no plan fixture) | `drill-3222-demomode-ratelimit.txt`, `ui/Badge.tsx:35` | `src/components/ui/Badge.tsx:35` |
| T-15 | P2 | Rate limiter | 7 calls with XFF 1.2.3.4, then one with XFF 5.6.7.8 | — | 429 from call 6. Spoofed XFF passes. No `Retry-After`. Rejected hits are stored too, so retrying extends the lockout | `drill-3222-demomode-ratelimit.txt` | `src/lib/http/ratelimit.ts` |
| T-16 | P2 | Plan input | constraints `originLandmarkId:"nowhere"`, or budget 0 | Warning | Unknown landmark is ignored silently. Budget 0: "lower the budget slider…" though it is already ₹0 | `plan:unknownLandmark`, `plan:budget0` | `src/features/planner/plan.ts` |
| T-17 | P2 | Security headers | `curl -I /` | CSP / frame-ancestors | none; `X-Powered-By: Next.js` | — | `next.config.ts` |
| T-18 | P2 | Docs drift | TASKS.md | T24/T37 status reflects PR #6 | T24/T37/T38/T39 still `[ ]`, T02 `[ ]`; no "local only" notes on prod-dependent `[x]` items | `docs/TASKS.md:17,89,125–127` | docs |

## 7. Status of PROJECT_REVIEW §6 items

| # | Status | Evidence |
|---|---|---|
| 0-1 Not deployed | STILL OPEN (by TASKS; not verifiable here) | T02 `[ ]` |
| 0-2 Priya prompt has no airport leg | STILL OPEN | T-01. The fixture and fallback do handle the airport hero prompt when typed |
| 0-3 Script numbers | STILL OPEN | T-02 |
| 0-4 Live LLM never run | STILL OPEN / UNVERIFIABLE | sandbox blocks providers |
| 1-1 Timeout budget | **FIXED** | shared deadline: 18 s structured, 12 s reason. Measured 12–18 s < maxDuration. Client 35 s / 60 s for plan. (New concern: T-04) |
| 1-2 DEMO_MODE / fixtures | PARTIAL | `DEMO_MODE` isolates AI, OSRM and weather. 3 parse fixtures give `source:"fixture"`; `demo.test.ts` covers it. Plan is not a fixture; badge wording (T-14); TASKS not updated |
| 1-3 Plan ↔ Move inconsistency | STILL OPEN | T-06 |
| 1-4 Night-safety copy | PARTIAL | plan warning reworded; Move toggle hint still contradicts (T-03) |
| 1-5 Rebudget limits | STILL OPEN | T-05 |
| 1-6 Split assumptions | PARTIAL | UI now uses the max-based comparison with honest wording; API midpoint and all-ride assumption unchanged (T-07, T-08) |
| 1-7 "Per person" | **FIXED** | "Total for 1 person / Total for 2 people: entry and food for each person, plus each ride's full fare" |
| 1-8 TASKS `[x]` on prod items | STILL OPEN | T-18 |
| 1-9 Hero data unverified | STILL OPEN | not testable |
| 2-1 Distance cap | STILL OPEN | T-11 |
| 2-2 OSRM throttle slot drift | STILL OPEN (code) | `osrm.ts` `reserveSlot` still advances before the `wait > 2000` rejection |
| 2-3 In-memory limiter / XFF | STILL OPEN (accepted) | T-15 |
| 2-4 Reason validator "safe" | STILL OPEN | `reason.ts:12` bans only "100% safe/completely safe" |
| 2-5 Safety toggle no effect at night | STILL OPEN | identical scores standard vs high at 22:00 |
| 2-6 Rain badge 50 vs 60 | STILL OPEN | `MoveView.tsx` `>= 50` |
| 2-7 OSM tiles, straight line | STILL OPEN (accepted) | screenshot |
| 2-8 Raw source IDs / "tariff" badge | STILL OPEN | `shots/mobile-07-move.png` |
| 2-9 Itinerary UX | PARTIAL | late-night check-in now correct; arrival-day grouping (T-09); dinner at Vidyarthi Bhavan ~21:38 (opening hours unverified) |
| 2-10 Parser misses | STILL OPEN | T-13 |
| 2-11 Slider after lowering | **FIXED** | always rebudgets from the original; back to ₹3,000 restores the original with no banner (verified in the browser) |
| 2-12 Security headers | STILL OPEN | T-17 |
| 2-13 Duplicate helpers | STILL OPEN | `matcher/filters.ts:14` haversineKm; `planner/totals.ts:33` isNight hard-codes 21 |
| 2-14 Delhi | STILL OPEN (accepted) | plan warns; transport/match 400 `unknown landmark blr_airport` for delhi; `/api/landmarks?city=delhi` → `[]` |
| 2-15 Test gaps | PARTIAL | now `client.test.ts` (mocked AI), `demo.test.ts` (route-level demo), `chronology.test.ts`, `budget.test.ts`. Still no UI tests and no hero-number snapshot test |

## 8. Not tested

- Live LLM output with any provider: parsing quality, Gemini structured-output compatibility, `source:"live"`.
- OSRM, ORS, Open-Meteo, map tiles.
- Vercel runtime: cold starts, `maxDuration` enforcement, multi-instance rate limiting.
- Real phones and touch dragging (Playwright tap only), screen readers.
- The keyboard `:focus-visible` ring on the budget slider: programmatic focus showed `outline: none`, Tab-reach was not checked.
- The OpenAI Responses-API success path through the mock (only hang and 500 were mocked).
