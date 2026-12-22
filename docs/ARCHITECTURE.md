# SmartJourney AI — Architecture

> **Status: updated 17 Dec 2026 to match the app.** This began as the design written before the build. §2 (layout), §3.8 (newer endpoints) and the environment and caching tables describe what exists now. The other contracts show intent; where they differ from the code, the Zod schemas in `src/lib/schemas/` are right.

Principle: **code owns every rupee, minute and gram of CO2; the LLM only translates intent in and explanation out.**

---

## 1. System diagram

```mermaid
flowchart LR
  U[Browser / phone] -->|HTTPS| UI[Next.js App Router pages<br/>src/app]
  UI --> API[/Route handlers<br/>src/app/api/*  Node runtime/]

  subgraph Features
    PL[features/planner<br/>prompt, validate, recompute, rebudget]
    TR[features/transport<br/>fares, scorer, reason facts]
    MA[features/matcher<br/>filters, score, split, explain]
    EX[features/explore<br/>India atlas, search, packing, passport]
  end

  API --> PL & TR & MA & EX & AC
  PL --> TR
  MA --> TR

  subgraph Lib
    SC[lib/schemas  Zod contracts]
    AI[lib/ai/client.ts<br/>provider chain + fixtures]
    GEO[lib/geo<br/>OSRM, cache, haversine, weather]
    AC[lib/accounts<br/>sessions, Google sign-in, saved data]
  end

  PL & TR & MA --> SC
  PL & MA --> AI
  TR --> GEO
  AI -->|primary| P1[(LLM provider 1)]
  AI -->|fallback| P2[(LLM provider 2)]
  AI -->|last resort| FX[(data/fixtures)]
  GEO --> OSRM[(OSRM FOSSGIS)]
  AC --> DB[(libSQL / Turso, optional)]
  GEO --> OM[(Open-Meteo)]
  GEO --> CACHE[(data/cache  committed JSON)]
  TR & PL & MA --> SEED[(data/seed/city/*.json)]
  UI --> TILES[(OSM tiles)]
```

ASCII fallback:

```
Browser ──> Next.js pages (src/app) ──> /api/* route handlers (thin, Node runtime)
                                              │
              ┌───────────────────────────────┼───────────────────────────┐
        features/planner ───uses──> features/transport <──uses─── features/matcher
              │                             │                             │
              └──> lib/ai/client.ts         └──> lib/geo ──> cache → OSRM → haversine
                   (LLM1 → LLM2 → rules)          │           Open-Meteo
                                                  └──> data/cache (committed)
        all features ──> lib/schemas (Zod, frozen)  ──> data/seed/<city>/*.json
```

One Next.js (App Router, TypeScript, Tailwind) app, deployed on **Vercel Hobby**. No separate backend (Render free tier spins down after 15 min idle and takes ~1 min to wake). Trip data is JSON in the repo. The only database is an optional libSQL/Turso one for accounts; without it the app runs the same for guests.

---

## 2. Repo layout & module boundaries

```
src/
  app/
    page.tsx                  # landing page: sign up, log in, Google or guest
    home/ plan/ move/ match/  # prompt, itinerary, ride comparison, ride partners
    dashboard/ account/ settings/ login/ signup/
    explore/ seasons/ passport/ packing/
    api/                      # thin route handlers, listed in §3
  features/
    planner/    parse, plan, template fallback, day schedule, rebudget, rescue
    transport/  fares, time, co2, scorer, facts, reason, departures, vehicles, reach
    matcher/    filters, score, split, explain
    explore/    atlas, search, coverage guard, destinations, seasons, packing, passport
  lib/
    schemas/    Zod contracts (frozen)
    ai/         client.ts providers.ts fixtures.ts
    geo/        route.ts osrm.ts haversine.ts weather.ts warmCache.ts
    accounts/   store.ts (users, sessions, saved data) google.ts session.ts data.ts
    http/       body parsing, error shape, rate limit
    seed/       typed loaders and seed schemas
  i18n/         six languages: interface messages and the Explore atlas
  components/   one folder per page, plus ui/, site/, motion/, background/, voice/
data/
  seed/<city>/  landmarks, places, tariffs (35 cities); profiles for Bengaluru
  cache/osrm/   road distance and time for every landmark pair, one file per city
  india/        atlas.json
  fixtures/     parse.json for DEMO_MODE
scripts/        release smoke test, road audit, atlas audit
```

Boundary rules:
- `src/app/api/*` handlers are **thin**: parse input with Zod → call a feature function → return. No business logic in handlers.
- Features may import `lib/*` and `features/transport` (the shared cost engine). Features never import each other's UI or internals otherwise.
- **All model calls** go through `src/lib/ai/client.ts`. **All external HTTP** goes through `src/lib/geo/*` or `lib/ai`.
- `src/lib/schemas` changes only via an announced PR (see [AGENTS.md](../AGENTS.md)).
- Pure functions (`fares`, `scorer`, `rebudget`, `filters`, `score`, `split`) have no I/O and are unit-tested with Vitest.

---

## 3. Contracts (spec — implement as Zod)

Schema rules for every LLM-facing schema: **flat**, no unions, no recursion, no records; **every field required**; use `.nullable()` instead of `.optional()`; enums for modes, time slots and preferences. (OpenAI strict mode rejects violations; Gemini via `@ai-sdk/google` accepts only an OpenAPI subset.)

### 3.1 Shared enums

```ts
// CONTRACT SPEC
City         = z.enum(["bengaluru", "delhi", …])       // 35 cities
Mode         = z.enum(["walk", "metro", "bus", "auto", "cab"])   // no bike_taxi in Bengaluru
TimeSlot     = z.enum(["early_morning", "morning_peak", "midday", "evening_peak", "night", "late_night"])
Preference   = z.enum(["balanced", "cheapest", "fastest", "greenest", "safest"])
SafetyPref   = z.enum(["standard", "high"])            // "high" = night-safety weighting on
Language     = z.enum(["en", "hi", "hinglish"])
TravelStyle  = z.enum(["budget", "explorer", "relaxed", "foodie", "culture"])
```

### 3.2 `POST /api/parse` — text → Constraints (LLM)

```ts
// CONTRACT SPEC
ParseRequest  = { text: string /* 1..500 chars */, city: City | null }
Constraints   = {
  city: City,
  originText: string | null,          // free text as typed, e.g. "airport"
  destinationText: string | null,
  originLandmarkId: string | null,    // resolved in CODE against seed landmarks, not by LLM
  destinationLandmarkId: string | null,
  days: number,                       // int 1..7
  budgetInr: number | null,           // total trip budget
  partySize: number,                  // int 1..6
  departAt: string | null,            // "HH:MM" local, 24h
  timeSlot: TimeSlot | null,
  preference: Preference,
  safety: SafetyPref,
  language: Language,
  interests: string[],                // ≤ 6 short tags
  womenOnlyCompanions: boolean
}
ParseResponse = { constraints: Constraints, source: "live" | "fallback" | "fixture", provider: string | null }
```

### 3.3 `POST /api/plan` — Constraints → Itinerary (LLM draft, code-owned numbers)

```ts
// CONTRACT SPEC — flat list of items, day is a field (no nested days[])
ItineraryItem = {
  id: string, day: number /* 1..days */, order: number,
  timeSlot: TimeSlot, title: string,
  placeLandmarkId: string | null,     // LLM picks from candidate list we send; code validates
  kind: z.enum(["visit", "food", "stay", "transit"]),
  estCostInr: number | null,          // LLM guess; OVERWRITTEN by seed value when landmark known
  costEstimated: boolean,             // set by CODE
  note: string | null
}
Leg = {                               // derived in CODE from consecutive items with landmarks
  id: string, day: number, fromLandmarkId: string, toLandmarkId: string,
  departAt: string /* HH:MM */, chosenMode: Mode, costInr: number, minutes: number, co2g: number
}
Itinerary = {
  city: City, days: number, budgetInr: number | null,
  items: ItineraryItem[], legs: Leg[],
  totals: { activitiesInr: number, transportInr: number, totalInr: number, co2g: number }, // CODE
  withinBudget: boolean,              // CODE: totalInr <= 1.1 * budgetInr
  warnings: string[]
}
PlanRequest  = { constraints: Constraints }
PlanResponse = { itinerary: Itinerary, source: "live" | "fallback" | "fixture" }
```

The LLM output schema is only `{ items: ItineraryItem[] }` (minus code-set fields). Code then: validates landmark IDs, enforces `day ∈ [1, days]` and day count = request, overwrites costs from seed, builds legs, runs the transport scorer per leg, computes totals, checks budget (≤ 1.1×). On violation → one retry with the validation error appended → fallback provider → fixture.

### 3.4 `POST /api/plan/rebudget` — deterministic, no LLM

```ts
// CONTRACT SPEC
RebudgetRequest  = { itinerary: Itinerary, newBudgetInr: number, preference: Preference }
DiffEntry        = { legId: string, day: number, fromMode: Mode, toMode: Mode,
                     deltaInr: number /* negative = saved */, deltaMinutes: number, reason: string /* template */ }
RebudgetResponse = { itinerary: Itinerary, diff: DiffEntry[], savedInr: number, feasible: boolean }
```

Algorithm (greedy, explainable): start from each leg's best-scored option; while `totalInr > newBudgetInr`, swap the leg whose next-cheaper option has the best `₹ saved / extra minute` ratio (respecting night-safety hard rules); stop when within budget or no swaps remain (`feasible=false`). Raising the budget runs the reverse (upgrade best `minutes saved / ₹`). Target < 50 ms; it runs on every slider release.

As implemented (#14, T61):

- **`feasible` = `totalInr ≤ newBudgetInr`** (no 10% tolerance; `isWithinBudget` in `planner/totals.ts`). `withinBudget` on a plan uses the same rule. `/api/plan` auto-fits an over-budget plan by running rebudget once and adds "Adjusted N rides to fit your ₹X budget." (or "Adjusted N rides, saving ~₹Y." when the floor is above the budget).
- **One price per option:** plan legs are priced by `compareLeg(..., { network: false })` and rebudget alternatives by `offlineRoute()` from `@/lib/geo/route` (committed cache, else haversine). Both use the same offline distance, so a plan leg and its rebudget alternative never differ in price. `/api/plan/rebudget` re-prices legs on the server and ignores client costs (#13).
- **Night rule in rebudget (stricter than the scorer):** on a leg that departs at night, rebudget never swaps **into** an option with a walk segment > 500 m **or any bus segment, including the 24 h airport bus**. The itinerary doesn't carry the safety flag, so it stays strict. The leg's original ride is kept as the baseline even if it is a bus. This is documented, not a bug; revisit post-freeze.


### 3.5 `POST /api/transport` — leg → ranked options + reason

```ts
// CONTRACT SPEC
TransportRequest = {
  city: City, fromLandmarkId: string | null, toLandmarkId: string | null,
  from: { lat: number, lon: number } | null, to: { lat: number, lon: number } | null,
  departAt: string /* HH:MM */, preference: Preference, safety: SafetyPref,
  partySize: number, rainCheck: boolean
}
Segment = { mode: Mode, km: number, minutes: number }        // e.g. walk 0.6 + metro 9.8 + walk 0.4
TransportOption = {
  id: string, label: string,                    // "Airport bus + auto"
  modes: Mode[], segments: Segment[],
  costMinInr: number, costMaxInr: number,       // equal for metered/slab fares; band for cab
  costEstimated: boolean,
  minutes: number, minutesFreeFlow: number, trafficMultiplier: number,
  walkMeters: number, co2g: number, co2Estimated: boolean,
  penalties: { nightWalk: number, nightBus: number, rain: number },
  score: number,                                // lower is better
  rank: number, excluded: boolean, excludedReason: string | null,
  sources: string[]                             // seed source ids for tooltip
}
TransportResponse = {
  options: TransportOption[],                   // sorted by rank
  recommendedId: string,
  reason: string,                               // 1–2 sentences
  reasonSource: "llm" | "template",
  facts: string[],                              // the grounded facts the reason may use
  routingSource: "osrm" | "ors" | "cache" | "haversine",
  weather: { precipProbability: number | null, source: "open-meteo" | "none" },
  estTrafficLabel: "est. traffic"
}
```

### 3.6 `POST /api/match` — same-leg companions

```ts
// CONTRACT SPEC
MatchRequest = {
  city: City, fromLandmarkId: string, toLandmarkId: string, departAt: string /* HH:MM */,
  windowMinutes: number /* default 20 */, user: {
    ageBand: z.enum(["18-21", "22-25", "26-30", "31+"]), gender: z.enum(["woman", "man", "nonbinary"]),
    sameGenderOnly: boolean, interests: string[], dailyBudgetInr: number | null, style: TravelStyle | null
  },
  vehicle: z.enum(["auto", "cab"])
}
Companion = {
  profileId: string, firstName: string, college: string,   // nothing else identifying
  departAt: string, minutesApart: number, score: number,
  components: { interests: number, timeOverlap: number, budget: number, style: number },
  why: string, whySource: "llm" | "template"
}
MatchResponse = {
  companions: Companion[],                                 // top 3
  split: { vehicle: "auto" | "cab", riders: number, totalFareMinInr: number, totalFareMaxInr: number,
           perHeadMinInr: number, perHeadMaxInr: number, bestSoloOptionLabel: string, bestSoloInr: number,
           cheaperThanSolo: boolean },
  demoData: true
}
```

### 3.7 `GET /api/health`

```ts
// CONTRACT SPEC — never calls the LLM or external APIs
HealthResponse = { ok: boolean, provider: string | null, fallbackProvider: string | null,
                   demoMode: boolean, commit: string | null, envPresent: Record<string, boolean>, time: string }
```

The route also returns `mode` (`ai` / `fallback` / `demo`), `accounts` and `cities`. `fallbackProvider` is always `null` and `envPresent` always `{}`, so they don't tell you whether a backup AI key is set. See [reports/semifinal-health.md](../reports/semifinal-health.md).

### 3.8 Endpoints added after the first design

| Endpoint | What it does | Contract |
|---|---|---|
| `POST /api/plan/rescue` | Reschedules a plan around a late arrival or an early finish, keeping the stops the traveller chose. Returns the new itinerary and what moved or dropped out, or a conflict. No LLM. | `features/planner/rescueContract.ts` |
| `POST /api/transport/times` | Scores our pick at seven departure times around the chosen one | `features/transport/departures.ts` |
| `POST /api/transport/vehicles` | Cheapest fare for each vehicle, with a better time to leave when there is one | `features/transport/vehicles.ts` |
| `POST /api/transport/fare-check` | Compares a driver's quote with our estimate | `features/transport/vehicles.ts` |
| `POST /api/transport/reach` | Places a fare budget covers, with optional limits on time and walking and an optional return trip | `features/transport/reach.ts` |
| `GET /api/landmarks`, `GET /api/explore` | Landmarks of a city; search of the India atlas | `lib/seed`, `features/explore` |
| `GET` / `PUT /api/me` | Who is signed in and their saved data; save one item. Same-origin only, 64 KB limit. | `lib/accounts/data.ts` |
| `/api/auth/google` | Google sign-in (OAuth 2.0 + PKCE) | `lib/accounts/google.ts` |
| `GET /api/transliterate` | Turns one typed word into an Indian script | the route itself |

### 3.9 Accounts and saved data

Saved trips, bucket list, passport, packing list, quiz best and home city live in `localStorage`. Guests keep them there only. For signed-in visitors `components/site/SessionProvider.tsx` keeps the account in step (rules in `reconcile.ts`):

- **First sign-in on a browser:** what was saved as a guest is added to the account.
- **After that:** the account's copy wins, so something deleted on one device stays deleted on the others.
- **A change the account hasn't received yet** is kept and sent on the next visit.
- **Signing out, or signing in as someone else,** clears the previous person's data from the browser.

Passwords are hashed with scrypt. Travel preferences on the account page stay on the device and are never sent.

Error shape for every route: `{ error: { code: string, message: string }, fallbackUsed: boolean }` with HTTP 4xx/5xx. UI routes should rarely see it — fallbacks first.

---

## 4. Transport scoring (deterministic, `features/transport/scorer.ts`)

### 4.1 Inputs per option
- **Distance**: OSRM route distance for car/foot (cached); metro = station-to-station distance + walk/auto access & egress; fallback haversine × detour 1.3–1.4 (assumption).
- **Time** (minutes, door-to-door):
  - car/auto: `osrmFreeFlowMinutes × trafficMultiplier(city, departAt)`; auto ≈ car speed −5%.
  - metro: access + wait (5–8 min) + in-vehicle at ~32–35 km/h + egress.
  - bus: distance / ~10–12 km/h + wait (estimate).
  - walk: distance / 4.5–5 km/h.
- **Cost (₹)**: see [DATA.md](DATA.md) — auto meter formula with night multiplier; metro slab; bus estimate; cab band × surge 1.0–2.0 (MoRTH 2025 cap = 2×). Score uses the band **midpoint**; UI shows the range.
- **CO2 (g)**: `factor[mode] g/pkm × km` (cab split: approximate as vehicle emission / riders — label "est.").
- **Walk (m)**, **traffic exposure** (0 for walk/metro, `(multiplier−1)/(maxMultiplier−1)` for road modes).

### 4.2 Formula

```
n(x) = (x − min_leg) / (max_leg − min_leg)      // min-max over non-excluded options of this leg; 0 if max == min

score = wCost·n(costMid) + wTime·n(minutes) + wCO2·n(co2g) + wWalk·n(walkMeters)
      + wTraffic·trafficExposure + wSafety·safetyPenalty + rainPenalty
lower = better
```

Default weights by user preference (design choice — tune with tests, document changes):

| Preference | wCost | wTime | wCO2 | wWalk | wTraffic | wSafety |
|---|---|---|---|---|---|---|
| balanced | 0.35 | 0.30 | 0.10 | 0.10 | 0.05 | 0.10 |
| cheapest | 0.60 | 0.15 | 0.05 | 0.05 | 0.05 | 0.10 |
| fastest | 0.10 | 0.60 | 0.05 | 0.10 | 0.05 | 0.10 |
| greenest | 0.20 | 0.20 | 0.40 | 0.05 | 0.05 | 0.10 |
| safest | 0.20 | 0.20 | 0.05 | 0.15 | 0.05 | 0.35 |

`safety = "high"` (or any departAt ≥ 21:00) multiplies wSafety by 2 and renormalizes.

### 4.3 Penalties & hard rules

*As implemented after #12 (T63); the values live in `scorer.ts` and `data/seed/bengaluru/tariffs.json`.*

- **Night window:** seed `nightPenaltyWindow` 21:00–05:00 (`isNight`). At night the `safety` weight is doubled, then all weights are renormalised to sum 1.
- **`nightWalk`** = `min(1, metres of walk segments longer than 500 m / 1000)`, at night only.
- **`nightBus`** (seed values): city bus `bus.nightPenalty = 0.5`, doubled to 1.0 when `safety: "high"`; airport bus `airportBus.nightPenalty = 0.2` (Vayu Vajra runs 24 h, so a smaller penalty, not doubled). The scorer uses `min(1, nightWalk + nightBus)` as the safety penalty.
- **Hard rule, night + `safety: "high"`:** any option with a walk segment > 500 m is **excluded** (shown greyed with the reason "A walk segment exceeds the 500 m limit after dark"). Late buses are not excluded; they rank lower. UI copy: "Night rules after 21:00: long walks excluded, late buses rank lower". With these rules, 51 of 630 Bengaluru landmark pairs change their #1 pick at 22:30 between `safety: "high"` and `"standard"`, and 0 at 12:00 (wave-1 integration sweep).
- **Airport legs:** no Auto (meter) option (the BBMP meter doesn't apply to a ~35 km airport run); autos are also omitted above 20 km road distance. Cab (app) gets a flat **+₹200 airport surcharge** (`AIRPORT_CAB_SURCHARGE_INR`, an estimate of toll and pickup fee; needs a human check). Hero leg at 22:00: cab band ₹788–2,137 est.
- **Input bounds:** same start and destination → 0 options with the reason "The start and destination are the same place."; trips over 80 km → 400 `invalid_leg`.
- **Rain** (Open-Meteo `precipitation_probability` > 60%): +0.2 to walk and auto options.
- **Exclusions**: walk-only if > 3 km (design choice); bike taxi never in Bengaluru (banned since 16 Jun 2025); and the metro and autos are only offered in cities that have them.
- **Tie-break**: lower `costMid`, then lower `minutes`.

### 4.4 Grounded reason
`facts.ts` builds a short list of strings from scorer output only, e.g. `["recommended: Airport bus + auto, ₹290, 75 min", "cab: ₹650–₹940 est., 50 min", "night: walk segment 900 m avoided"]`. The LLM receives **only facts** and returns `{ reason: string }` (≤ 2 sentences). Validator: every `₹`/minute number in the reason must appear in the facts; else retry once → template: `"{label} is {rank-1 trait}: ₹{x}, {y} min. {runner-up} is {Δmin} min faster but ₹{Δ₹} more."` (The example numbers above are illustrative, from the research notes — real numbers come from the scorer.)

### 4.5 Tests (Vitest, `scorer.test.ts`, `fares.test.ts`) — minimum set
1. Bengaluru auto: 2 km → ₹36; 5 km → ₹36 + 3×18 = ₹90; same at 23:00 → ×1.5 = ₹135.
2. Delhi auto: 1.5 km → ₹30; 23:30 → +25%.
3. Metro slab boundaries (exact km at slab edges).
4. Cab band: max ≤ 2 × base-fare formula high band (surge cap).
5. `cheapest` preference ranks bus/metro above cab on Airport → Indiranagar.
6. `fastest` at 03:00 (multiplier 1.0) ranks cab first.
7. Night penalty: walk segment > 500 m after 21:00 lowers its rank.
8. Normalization with all-equal values does not produce NaN.
9. Rebudget: lowering budget never increases total cost; diff sums to `savedInr`.
10. Matcher: women-only filter never returns non-matching gender; under-18 never returned.

---

## 5. Matcher (`features/matcher/`)

1. **Hard filters (code, before any scoring or LLM):** same city; candidate leg origin and destination each within **2 km** of the user's (or same landmark IDs); departure within **±windowMinutes (default 20)**; candidate `discoverable = true`; age band 18+; if user `sameGenderOnly` → candidate gender equals user's **and** candidate accepts; candidate's own `sameGenderOnly` honoured symmetrically; not blocked.
2. **Score:** `0.5·cos(interests) + 0.25·timeOverlap + 0.15·(1 − |bA − bB| / max(bA, bB)) + 0.10·styleMatch`, where `timeOverlap = 1 − minutesApart / window`. As built, `cos` is **Jaccard overlap on interest tags**; embeddings were not added.
3. **Split:** `riders = min(1 + companions shown, capacity[vehicle])` (capacity: auto 3, cab 4 — assumption, verify), returned as `split.riders`; `perHead = ceil(fareBand / riders)`; compare with the best solo option from the transport scorer (band midpoint). `cheaperThanSolo` is true only if the per-head **high** end < the solo fare, so a range that straddles the solo fare is never called cheaper (T66).
4. **Explain (top 3 only):** LLM receives only non-identifying fields (interest tags, budget band, style, minutes apart) → one sentence; template fallback.
5. **Safety-by-design UI:** first name + college only; masked "Request to connect" (no phone numbers); meet at seeded public pickup points; "Share trip" button (share link/text); report & block; "Demo data — fictional profiles" label. KYC / DigiLocker / college-email OTP = roadmap.

---

## 6. LLM call policy (`src/lib/ai/client.ts`)

| Rule | Detail |
|---|---|
| Single entry point | `generateStructured({ feature, schema, system, prompt, fixtureKey })` and `generateReason(...)`. Nothing else imports a provider SDK. |
| SDK | **Vercel AI SDK**: `generateText` with `output: Output.object({ schema })` (`generateObject` is deprecated in v6/v7 — **verify** installed version's API). |
| Schemas | Flat; all fields required; `.nullable()` not `.optional()`; enums; no unions/recursion. |
| Timeout | `AbortSignal.timeout(AI_TIMEOUT_MS)`, default **15 000–20 000 ms** per attempt. Route `maxDuration` ≤ 60 s. Node runtime, never Edge. |
| Validation | Always `schema.safeParse` + business checks, even with strict structured output (refusals / incomplete responses happen). |
| Retry | **One** retry on 429/5xx honouring `Retry-After` (cap 3 s), or on validation failure with the error message appended to the prompt. |
| Fallback chain | primary provider → fallback provider → **rule-based parser and templates** (saved parse fixtures in `DEMO_MODE`). Response carries `source` so the UI shows an "offline mode" badge instead of an error. |
| DEMO_MODE | If `DEMO_MODE=true` and the normalized prompt hash matches a hero fixture, return it immediately (no network). |
| No arithmetic | The LLM never computes totals, fares, durations or CO2. It may only pick IDs from lists we send and write prose from facts we send. |
| Data minimization | Matcher prompts get no names, colleges, photos or exact locations. |
| Keys | Server-side env only; never `NEXT_PUBLIC_*`; never logged. |
| Rate limit | Per-IP limit on `/api/parse`, `/api/plan`, `/api/transport` (reason), `/api/match` (60 requests per 10 minutes by default). In-memory is per-instance on serverless — acceptable best effort. |
| Caching | In-memory LRU of successful live responses keyed by (feature, normalized input) for the instance lifetime. |
| Models | Dev: Gemini Flash-Lite or a Groq strict-mode model. Demo: $5–10 paid credit on one provider. **Model IDs and quotas UNVERIFIED — check consoles on build day.** |

---

## 7. External services

| Service | Used for | Auth | Limits (as reported, Dec 2026) | Attribution / headers | Our fallback |
|---|---|---|---|---|---|
| **Google Input Tools** | typing an Indian language in the prompt box (`/api/transliterate`); common words use a built-in list | none | unofficial endpoint, no published terms or uptime | one Latin word at a time, sent by our server; 3.5 s timeout | the word stays as typed |
| **OSRM** FOSSGIS (`router.project-osrm.org`, `routing.openstreetmap.de`) | car / foot / bike routes | none | **≤ 1 req/s**, "reasonable, non-commercial", no uptime guarantee | OSM attribution; coords are **lon,lat**. Per-profile URL paths on routing.openstreetmap.de **UNVERIFIED** | committed cache → haversine × 1.3–1.4 |
| **openrouteservice** | backup routing | free key | **2,000 directions/day, 40/min**, rolling 24 h (a third-party listing claims paid — conflict) | OSM/ORS attribution | haversine (**not wired in**) |
| **Nominatim** (OSMF) | landmark coordinates, once, offline | none | ≤ 1 req/s; custom User-Agent | ODbL / OSM attribution | committed seed |
| **Overpass** | build seed POI/station lists (offline, scripts only) | none | slot-based; ~<10k/day guidance (UNVERIFIED); mirror `overpass.kumi.systems` | ODbL / OSM attribution | committed seed |
| **Open-Meteo** | rain probability | none | **<10,000/day, 5,000/h, 600/min**; non-commercial only | **CC BY 4.0 attribution required** | skip rain penalty |
| **OSM raster tiles** | map tiles (Leaflet) | none | light use; Referer required; no bulk/prefetch | © OpenStreetMap contributors | list view |
| **Gemini API** | parse / plan / reason / embeddings | key | per **project**; free Flash ≈ 20 RPD, Flash-Lite ≈ 500 RPD (third-party, Sep–Nov 2026); `gemini-embedding-001` $0.15 / 1M paid tokens | — | fallback provider |
| **Groq** | dev / fallback LLM | key | per org & model; console only (third-party ~30 RPM / ~1,000 RPD unconfirmed; an unverified blog claims a cut on 14 Dec 2026) | — | fixture |
| **OpenRouter** `:free` | optional fallback | key | 20 req/min; **50/day**, or 1,000/day after buying ≥10 credits | — | fixture |
| **Claude API** (Anthropic) | optional primary / fallback LLM, incl. fare photos | key | paid: Claude Opus 5.6 is $4 / $20 per 1M input / output tokens; needs 30-day data retention; rate limits per organization | — | fallback provider |

Footer on every page: "Routing © OpenStreetMap contributors (OSRM) · Weather: Open-Meteo (CC BY 4.0) · Map tiles © OpenStreetMap contributors · Fares: official tariffs where available, otherwise ~est."

---

## 8. Environment variables

| Name | Scope | Required | Notes |
|---|---|---|---|
| `AI_PROVIDER` | server | no | e.g. `google` \| `groq` \| `openai` \| `openrouter` \| `anthropic` |
| `AI_MODEL` | server | no | provider default if empty |
| `AI_FALLBACK_PROVIDER` / `AI_FALLBACK_MODEL` | server | recommended | second provider in chain |
| `GOOGLE_GENERATIVE_AI_API_KEY` | server | if Google | default env name for `@ai-sdk/google` (verify) |
| `GROQ_API_KEY` / `OPENAI_API_KEY` / `OPENROUTER_API_KEY` / `ANTHROPIC_API_KEY` | server | per provider | never `NEXT_PUBLIC_` |
| `AI_TIMEOUT_MS` | server | no | default 18000 |
| `OSRM_BASE_URL` | server | no | default FOSSGIS host |
| `GEOCODER_USER_AGENT` | server | no | sent with OSRM requests |
| `DEMO_MODE` | server | no | `true` serves hero fixtures instantly |
| `RATE_LIMIT_PER_10MIN` | server | no | default 60 |
| `VERCEL_GIT_COMMIT_SHA` | provided by Vercel | — | surfaced in `/api/health` |
| `AUTH_DATABASE_URL` / `AUTH_DATABASE_TOKEN` | server | for accounts | hosted libSQL/Turso; `TURSO_*` names also work |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | server | for Google sign-in | needs the accounts database too |
| `AUTH_URL` | server | no | fixed public URL for the Google redirect |

Commit a `.env.example` with names only. Never commit `.env*` with values.

---

## 9. DEMO_MODE & caching

| Layer | What is cached | Where | Invalidation |
|---|---|---|---|
| Demo fixtures | `parse` answers for the hero prompts; plans come from the template planner | `data/fixtures/parse.json` (schema-validated in a test) | regenerate after a schema change |
| Routing | OSRM road distance and time for every landmark pair in all 35 cities | `data/cache/osrm/<city>.json`, built by `src/lib/geo/warmCache.ts` | manual |
| Geocode | landmark list | `data/seed/<city>/landmarks.json` | manual |
| Weather | per city per hour | in-memory | 1 h TTL |
| LLM | successful live responses | in-memory LRU | instance lifetime |

Hero prompts:
1. `Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye` (Plan)
2. `Airport to Indiranagar hostel at 10 pm, cheapest safe option` (Move)
3. Matcher request for the same leg at 22:00, women-only on (Match)

Seeded profile legs store **time-of-day only** (not dates) so matches still appear on Demo Day (20 Dec). The UI lets the presenter set "depart at 22:00" so a daytime demo shows the night behaviour.

---

## 10. Deployment & reliability checklist

- [ ] Vercel project linked; production branch = `main`; preview deploy per PR.
- [ ] All route handlers `export const runtime = "nodejs"`; `maxDuration` set (≤ 60).
- [ ] Env vars set in Vercel for Production **and** Preview; `.env.example` committed.
- [ ] `/api/health` returns `ok: true` with provider, demoMode, commit.
- [ ] Map loaded via `next/dynamic(..., { ssr: false })` from inside a `"use client"` component; `leaflet` never imported in server code.
- [ ] Every external call: timeout + fallback; every LLM response: `safeParse`.
- [ ] Fallback drill passed: (a) remove LLM key → app still completes hero journey with badges; (b) point `OSRM_BASE_URL` at a dead host → cache/haversine used; (c) DEMO_MODE on → hero in < 1 s.
- [ ] Per-IP rate limit active on AI routes.
- [ ] No secrets in client bundle (search build output for key prefixes).
- [ ] Attribution footer visible; estimated values show "~₹ est."; traffic says "est. traffic".
- [ ] LLM credit topped up through 20 Dec.
- [ ] Daily health check through Demo Day (20 Dec).
- [ ] Backup: local `pnpm dev` on the demo laptop + recorded video.
