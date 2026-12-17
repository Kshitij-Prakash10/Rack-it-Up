# SmartJourney AI — Task Board

**How to use:** see [AGENTS.md](../AGENTS.md#how-to-pick-up-a-task). Change status in the same PR that starts/finishes the work.

Status: `[ ]` todo · `[~]` in progress — add `(@name, HH:MM)` · `[x]` done — add PR # · `[-]` cut/deferred (say why)
Roles: **A** AI/backend · **B** frontend · **C** data/maps · **D** pitch/demo. Times are IST. Milestones and timeline: [PLAN.md](PLAN.md#4-48-hour-timeline-ist). Contracts: [ARCHITECTURE.md](ARCHITECTURE.md#3-contracts-spec--implement-as-zod). Data: [DATA.md](DATA.md).

> No task may start writing application code before **Fri 11 Dec 2026, 18:00 IST**.

---

## M0 — Skeleton live (due Fri 21:00)

- [x] **T01 Scaffold app** · A · deps: — · 45m
  - Next.js App Router + TypeScript + Tailwind in `src/`, pnpm, ESLint, Vitest; scripts `dev`, `build`, `lint`, `typecheck`, `test`; `.env.example` (names only); `.gitignore` covers `.env*`.
  - ✅ `pnpm build && pnpm lint && pnpm typecheck && pnpm test` pass locally.
- [ ] **T02 Vercel deploy** · A · deps: T01 · 30m
  - Project linked, prod = `main`, preview per PR, env vars set for Production + Preview.
  - ✅ Production URL loads; a PR gets a preview URL.
- [x] **T03 `/api/health`** · A · deps: T02 · 20m
  - Returns `{ok, provider, fallbackProvider, demoMode, commit, envPresent, time}`; no LLM/external calls; Node runtime.
  - ✅ Works on prod; commit matches latest `main` SHA. *(Local only, not verified on prod.)*
- [x] **T04 Freeze Zod schemas** · A (C reviews) · deps: T01 · 90m
  - `src/lib/schemas/{constraints,itinerary,transport,profile,match,seed,index}.ts` per ARCHITECTURE §3; flat, all required, `.nullable()`, enums.
  - ✅ Merged to `main` and announced; a test round-trips one sample object per schema.
- [x] **T05 App shell & shared UI** · B · deps: T01 · 2h
  - Pages `/`, `/plan`, `/move`, `/match`; mobile-first layout; `EstBadge` ("~₹ est."), `OfflineBadge`, `SourcesTooltip`; attribution footer (OSM, Open-Meteo CC BY 4.0, map tiles).
  - ✅ Deployed; navigable on a phone.
- [ ] **T06 Tonight's verification sweep** · D · deps: — · 1h
  - ~~Adaption sign-up~~ (not pursued); download official deck template; P0 rows in [VERIFY.md](VERIFY.md).
  - ✅ P0 rows filled in VERIFY.md; template in team drive.
- [x] **T07 Decisions: theme + OxCode** (theme AI for Everyday India; no sponsor tracks) · D (all) · deps: — · 15m
  - Theme = AI for Everyday India; decide whether anyone opts into the OxCode internship (commits via OxCode agent).
  - ✅ Recorded in PLAN.md / team chat.

## M1 — Contracts, data, scorer (due Sat 03:00)

- [x] **T08 Seed Bengaluru tariffs** · C · deps: T04 · 1.5h
  - `auto_tariff.json`, `metro_fares.json`, `bus_fares.json`, `cab_estimates.json`, `common/sources.json` with provenance (DATA §8).
  - ✅ Validates against seed schema; estimates flagged.
- [x] **T09 Seed speeds, traffic, CO2** · C · deps: T04 · 45m
  - `speeds.json`, `traffic_multipliers.json`, `common/co2_factors.json`, `city.json`.
  - ✅ Validates; metro CO2 marked estimated.
- [x] **T10 Seed landmarks & places** · C · deps: T04 · 1.5h
  - ~30 Bengaluru landmarks with aliases + public pickup flags (incl. airport, Indiranagar hostel area); `places.json` itinerary candidates. Coordinates fetched once offline (≤1 req/s, custom UA).
  - ✅ Validates; hero landmarks present.
- [x] **T11 Seed profiles** · D · deps: T04 · 1.5h
  - ~40 fictional profiles; ≥2 women students on Airport → Indiranagar within ±20 min of 22:00; time-of-day only; `isDemo: true`.
  - ✅ Validates; hero match guaranteed by a test.
- [x] **T12 Geo lib** · C · deps: T04 · 2h
  - `lib/geo`: OSRM client (server-side 1 req/s throttle, timeout, lon,lat order), committed-cache lookup, ORS fallback, haversine × detour fallback; returns `routingSource`.
  - ✅ Unit test for haversine; manual call works; dead OSRM URL falls back.
- [ ] **T13 Warm routing cache** · C · deps: T10, T12 · 45m
  - `scripts/warm-cache.ts` stores car + foot routes for 10–20 demo OD pairs in `data/cache/osrm/bengaluru/`.
  - ✅ Files committed; app uses cache with network disabled.
- [x] **T64 Audit fix: geo + seed** · C · #11 — committed-cache/haversine `offlineRoute` (no OSRM memo leak), warm-cache CLI, OSRM recovery, landmark and meal-slot fixes. Verified locally, not on prod.
- [x] **T14 Fare functions** · C · deps: T08 · 1h
  - Pure `fares.ts`: auto (night multiplier), metro slab, bus estimate, cab band with surge ≤ 2.0.
  - ✅ Tests 1–4 from ARCHITECTURE §4.5 pass.
- [x] **T15 Transport scorer** · C · deps: T09, T12, T14 · 3h
  - Pure `scorer.ts` + `facts.ts`: options incl. combos (bus + last-mile auto, metro + walk), min-max normalization, preference weights, night/rain penalties, exclusions, tie-break.
  - ✅ ≥8 Vitest tests (ARCHITECTURE §4.5 #5–8) green; ranks 5 modes for Airport → Indiranagar. **= M1 exit.**
- [x] **T63 Audit fix: transport scorer + reason** · C · #12 — night rules, no airport auto, airport cab surcharge, grounded reason text, input bounds. Verified locally, not on prod.
- [x] **T16 AI client** · A · deps: T04 · 2.5h
  - `lib/ai/client.ts`: AI SDK `generateText` + `Output.object`; timeout; 1 retry (429/5xx/validation); fallback provider; fixture; `source` field; in-memory LRU.
  - ✅ With no keys set, returns fixture + `source: "fixture"`; with key, live result validated.
- [x] **T17 Seed loader & validation test** · C · deps: T04, T08–T11 · 30m
  - `lib/seed/load.ts` typed loaders; one Vitest test validates every seed + fixture file.
  - ✅ A malformed seed edit fails `pnpm test`.

## M2 — Hero steps 1–2 on prod (due Sat 15:00)

- [x] **T18 `/api/parse`** · A · deps: T16 · 2h
  - Hinglish/English → `Constraints`; landmark resolution in code via aliases; few-shot examples in prompt.
  - ✅ Priya prompt → city bengaluru, days 2, budget 3000, safety high, on prod. *(Local only, not verified on prod.)*
- [x] **T19 `/api/transport`** · A + C · deps: T15, T20 · 1.5h
  - Thin handler → scorer → reason; returns `TransportResponse`.
  - ✅ Airport → Indiranagar at 22:00 returns ranked options on prod in < 5 s (live) / < 1 s (cache). *(Local only, not verified on prod.)*
- [x] **T20 Grounded reason** · A · deps: T15, T16 · 1.5h
  - LLM gets only `facts`; validator checks numbers ⊂ facts; template fallback.
  - ✅ Killing the key yields template reason, `reasonSource: "template"`.
- [x] **T21 Comparison card UI** · B · deps: T05, (T19) · 3h
  - Ranked list: ₹ (range for cab), minutes, "est. traffic", CO2, walk m, penalties chips, reason, sources tooltip, preference switcher, depart-at control.
  - ✅ Works on phone; renders fixture and live data.
- [x] **T22 `/api/plan`** · A · deps: T16, T15, T10 · 3h
  - LLM draft (flat items, landmark IDs from candidate list) → code validation, cost overwrite, legs, scorer per leg, totals, budget check (≤ 1.1×), retry/fallback.
  - ✅ Priya prompt → 2-day plan with code totals on prod; bad LLM output never reaches UI. *(Local only, not verified on prod.)*
- [x] **T23 Planner UI** · B · deps: T05, T22 · 3h
  - Constraint chips, day-by-day list, legs clickable → comparison card, totals, offline badge.
  - ✅ Hero steps 1–2 work end-to-end on prod. **= M2 exit.** *(Local only, not verified on prod.)*
- [x] **T60 Audit fix: hero landing + Plan UI** · B · #10 — airport hero chip, Compare link carries party/pref/safety, estimate labels, demo badge, budget slider. Verified locally, not on prod.
- [x] **T24 Hero fixtures v1** · A · #6 (parse fixtures only, `data/fixtures/parse.json`; no plan fixture yet; local only, not verified on prod) · deps: T18, T19, T22 · 45m
  - Save schema-valid live responses for hero prompts to `data/fixtures/`.
  - ✅ Fixture validation test passes.

## M3 — Hero steps 3–5 on prod (due Sat 21:00)

- [x] **T25 Re-budget algorithm + route** · C (algo) + A (route) · deps: T15, T22 · 2.5h
  - Greedy downgrade/upgrade per ARCHITECTURE §3.4; diff entries; `/api/plan/rebudget` (no LLM).
  - ✅ Test: lower budget never raises cost; diff sums to `savedInr`; < 50 ms.
- [x] **T62 Audit fix: API guards + provider reliability** · A · #13 — rebudget/prompt input caps, server-side re-pricing, AI cool-down, Retry-After, security headers. Verified locally, not on prod (live LLM never run).
- [x] **T61 Audit fix: planner auto-fit + one price per option** · A · #14 — `feasible` = total ≤ budget, auto-fit to budget, plan and rebudget priced from the same offline route. Verified locally, not on prod.
- [x] **T26 Budget slider + diff UI** · B · deps: T23, T25 · 2h
  - Slider (debounced on release), animated leg swaps, diff banner "swapped cab → metro on day 2, saved ₹X".
  - ✅ ₹3,000 → a lower budget shows a diff on prod (the old ₹1.8k target is below the hero plan's floor since #14). *(Local only, not verified on prod.)*
- [x] **T27 Matcher core** · D · deps: T11, T15 · 3h
  - `filters.ts`, `score.ts` (cosine or Jaccard fallback), `split.ts`; tests incl. women-only and 18+.
  - ✅ ARCHITECTURE §4.5 #10 green; hero returns ≥2 companions.
- [x] **T28 `/api/match` + explanation** · D + A · deps: T27, T16 · 1.5h
  - Top 3 with "why" (non-identifying fields only; template fallback); split vs best solo option.
  - ✅ Works on prod with and without LLM key. *(Local only, not verified on prod.)*
- [x] **T29 Matcher UI + safety UI** · B · deps: T28 · 2.5h
  - Women-only toggle, companion cards (first name + college only), per-head split vs solo, masked "Request to connect", public pickup point, Share trip, Report/Block, "Demo data — fictional" label.
  - ✅ Hero step 4 on prod. *(Local only, not verified on prod.)*
- [x] **T65 Audit fix: Move + Match UI** · B · #15 — Move reads party/pref/safety from the Compare link, night-rules copy, "Safety first" chip, "tariff · est. distance" badge and publisher names, rain warning above 60%, Match "Top N fit" rider note and demo copy, AA contrast for leaf/signal text, visible focus rings, live region on results. Verified locally, not on prod.
- [x] **T66 Audit fix: matcher split, demo script, docs reconciliation** · D · #17 · `cheaperThanSolo` = per-head high end < solo; rename blr_p24; demo script with re-captured numbers; README; task IDs renumbered (audit fixes were T50–T56, which clashed with T50–T55 below).
- [x] **T30 CO2 badge** · C (calc) + B (UI) · deps: T22 · 1h
  - Trip CO2 vs all-cab baseline (kg and %).
  - ✅ Hero step 5 on prod. **= M3 exit.** *(Local only, not verified on prod.)*

## M4 — Depth & polish (Sat 21:00 → feature freeze Sun 03:00)

- [x] **T31 Rain penalty** · C · deps: T12, T15 · 1h — Open-Meteo `precipitation_probability` > 60% → walk/auto penalty; 1 h cache; attribution. ✅ Mocked rain flips ranking in a test.
- [x] **T32 Map (last)** · B · deps: T21 · 2h — react-leaflet or MapLibre + OpenFreeMap via `next/dynamic(..., {ssr:false})` inside a client component; route polylines per mode. ✅ `pnpm build` passes; pages work if map fails.
- [ ] **T33 Landmark search (optional)** · C · deps: T10 · 1.5h — `/api/geocode`: seeded aliases first, then Photon (debounced 300 ms), Nominatim ≤1 rps with custom UA, cached. ✅ Never called per keystroke without debounce.
- [ ] **T34 Delhi seed (optional)** · C · deps: T08–T10 · 2h — only if M3 done early; otherwise defer to semi-final (T52). ✅ Delhi leg ranks correctly.
- [ ] **T35 Hinglish parser polish** · A · deps: T18 (T42) · 1.5h — few-shot bank, spelling variants; measure on eval set if available. ✅ Accuracy number recorded.
- [x] **T36 Rate limiting** · A · deps: T18–T22 · 45m — per-IP limit on AI routes (e.g. 20 / 10 min); friendly message. ✅ Burst test returns 429 after limit.

## M5 — Demo-ready (due Sun 10:00)

- [x] **T37 DEMO_MODE** · A · #6 (local only, not verified on prod) · deps: T24 · 1h — hero prompts served from fixtures (normalized-prompt hash) with no network. ✅ < 1 s on prod with `DEMO_MODE=true` (preview).
- [x] **T38 Bug bash** · all · #4, #7 (local only, not verified on prod) · deps: M3 · 2h — full journey on a phone and a laptop on prod; file issues; fix only blockers. ✅ Clean run-through twice.
- [ ] **T39 Fallback drill** · A + C · deps: T37 · 45m — (a) no LLM key, (b) dead OSRM URL, (c) DEMO_MODE on. ✅ All three complete the hero journey without error screens.
- [ ] **T40 README getting started** · D (A reviews) · deps: T01 · 1h — fill README "Getting started", env table, live / estimated / mocked table, attributions, Adaption section if GO. ✅ A teammate sets up from README alone.

## Optional track — Adaption — **CUT** (sponsor tracks not pursued, 12 Dec)

- [-] **T41 Invent dataset** · D · deps: T04, T06 · 2h + wall-clock — `scripts/adaption/invent.py`: Hinglish/English requests → `Constraints` JSON; `estimate=True` first; record run ID & credits. ✅ ≥300 usable rows by Sat 09:00 (Gate #1).
- [-] **T42 Expand + eval split** · D · deps: T41 · 1.5h — long-tail expand (tier-2, night, women-solo, low budget, code-mixed spelling); hold out ~150 eval rows; few-shot bank. ✅ Files in `data/adaption/` + run IDs in README.
- [ ] **T43 Competitor hands-on screenshots** · D · deps: — · 1h — VERIFY §6. ✅ Screenshots in team drive; slide 3 table filled.
- [-] **T44 Wire few-shot bank into parser** · A · deps: T18, T42 · 1h ✅ Parser uses bank; no latency regression > 1 s.
- [-] **T45 Before/after eval (+ fine-tune if Gate #2 GO)** · D + A · deps: T42, T44 · 2h — `scripts/adaption/eval.ts|py`: field-level accuracy before vs after; optional Together AI fine-tune behind provider interface. ✅ Number + run IDs recorded for video/deck.

## M6 — Assets (due Sun 14:00)

- [ ] **T46 Video ≤ 3:00** · D (+B screen capture) · deps: M5 · 4h — script in [DEMO_AND_PITCH.md §2](DEMO_AND_PITCH.md#2-timed-3-minute-video-script--300-hard-limit). ✅ Uploaded; plays logged-out; ≤ 3:00.
- [ ] **T47 Deck on official template** · D · deps: T43 · 3h (skeleton Sat evening) — [DEMO_AND_PITCH.md §3](DEMO_AND_PITCH.md#3-deck-outline-10-slides-official-rack-it-up-template). ✅ PDF exported; numbers match the app.

## M7 — Submission (due Sun 17:00)

- [ ] **T48 Freeze & tag** · A · deps: M5 · 30m — freeze `main` at 14:00 (blocker fixes only, announced); final prod check; tag `submission-2026-12-13` after submit. ✅ Health ok; tag pushed.
- [ ] **T49 Submit on Unstop** · D · deps: T46, T47, T48 · 30m — [checklist](DEMO_AND_PITCH.md#5-unstop-submission-checklist-target-sun-13-dec-1700-ist-official-deadline-1800-grace-unconfirmed). ✅ Submitted by 17:00; screenshot shared.

## Post-hack — review, semi-final, Demo Day

- [x] #21 **T68 Optional accounts** · A/B — username signup, login and logout backed by a local or hosted libSQL database. Hosted Vercel configuration remains to be verified.
- [x] #30 **T69 Planner route and place accuracy** · A/C — preserve requested endpoints, validate the selected city and places, and route named venues to their own coordinates.
- [x] **T70 Destination-aware plans** · A — refuse other-city destinations ("Hyderabad → Varanasi") with a clear message, plan Bengaluru with a warning when only the origin is another city, always visit an attraction destination on day 1, keep stops near the stay, and cap AI activity picks to the budget.
- [ ] **T50 Keep-alive** · A · 14–20 Dec daily · 10m/day — `/api/health` + hero click-through; LLM credit balance; no pushes to prod before 16 Dec 10:00. ✅ Log in team chat.
- [ ] **T51 Semi-final scope pick** · all · Wed 16 Dec 10:30 · 30m — choose 2–3 "what changed" items (Delhi, Adaption fine-tune, voice output, panel feedback). ✅ Recorded in PLAN §8.
- [ ] **T52 Semi-final build** · all · 16 Dec → 17 Dec 18:00 — on `semifinal` branch with preview; merge + deploy prod by 18:00 17 Dec. ✅ Hero journey still passes T39 drill.
- [ ] **T53 Semi-final resubmission** · D · by Thu 17 Dec 20:00 (deadline 22:00) — updated link, repo, video, deck, **change note**. ✅ Submitted; screenshot.
- [ ] **T54 Finalist prep** · all · 18–19 Dec — tech check on 19 Dec; rehearse ×3; [live-demo safeguards](DEMO_AND_PITCH.md#4-live-demo-safeguards-demo-day-sun-20-dec-online). ✅ Tech check passed.
- [ ] **T55 Demo Day** · all · Sun 20 Dec — live online demo from prod with DEMO_MODE ready. ✅ Delivered.
- [x] T71 More cities: seed landmarks, places, fares and OSRM routes for Delhi, Mumbai, Hyderabad, Chennai, Kolkata, Jaipur, Agra, Varanasi, Goa and Mysuru; the plan's city comes from the destination (`schema:` City enum extended)

## Semi-final upgrade (16 Dec)

- [x] **T72 India atlas data** · C/B — `data/india/atlas.json` (28 states + 8 UTs, 190+ cities, facts, food, festivals, tips, tile grid) + `src/features/explore` loader, search and tests. ✅ Schema test, live cities = `City` enum.
- [x] **T73 `GET /api/explore`** · A — list / `?q=` / `?region=` / `?state=`; cached, rate-limited; `/api/health` reports atlas stats. ✅ API tests.
- [x] **T74 Coverage guard** · A — `422 city_not_covered` with state + suggestions for uncovered places; Plan shows a coverage card. ✅ Shimla → 422, Ooty → suggests Chennai, hero prompt unaffected.
- [x] **T75 Move in 11 cities** · B — city chips, city-aware landmarks/defaults, `?city=`, Compare links carry the itinerary's city, race-bar charts. ✅ Delhi leg compares; helpers tests.
- [x] **T76 Explore page + motion system + landing refresh** · B — `/explore` (tile map, state panel, swipe deck, spin wheel, quiz, bucket list), click sparks, tilt cards, count-up, scroll reveals, page transitions, reduced-motion off-switch. ✅ Playwright drag checks (swipe save/skip, wheel fling, bucket reorder), mobile + dark screenshots.
- [x] **T77 App shell** · B — left sidebar with every section (collapsible, mobile drawer), Back button + breadcrumb, "Made by Team SuperNova" footer.
- [x] **T78 Google sign-in + data sync** · A — `/api/auth/google` (+ `/callback`, PKCE, state/nonce cookie), `account_identities` + `account_data` tables, `GET/PUT /api/me`; off without `GOOGLE_CLIENT_*` or the database. ✅ Unit + route tests; register → sync → second device verified locally.
- [x] **T79 Welcome screen + dashboard** · B — first visit to `/` shows Register / Sign in / Google / guest (`sj_guest` cookie); `/dashboard`, upgraded `/account`.
- [x] **T80 Season finder, passport, packing list** · B/C — `/seasons`, `/passport`, `/packing` with pure, tested logic in `src/features/explore/{seasons,passport,packing}.ts`.
- [x] **T81 Landing page** · B — `/welcome` (first visit to `/` redirects there): wordmark, benefits, how it works, interactive ride sample, Explore map, who it's for, trust, FAQ; sign up / log in / Google / guest inline; language + theme in its top bar.
- [x] **T82 Settings + saved trips** · B — `/settings` (theme incl. device, language, reduce animations, compact sidebar, home city, export/clear data, deployment status); "Save trip" on plans synced as `trips`, listed on the dashboard.
- [x] **T83 Vercel config** · A — `AUTH_URL` set for production; Turso already connected; Google setup steps in `docs/DEPLOY_SETUP.md`; `/api/health` reports `google`.
- [x] **T84 Landing at /** · B — `/` always shows the landing page (signed-in users see "Welcome back"); the app home moved to `/home`; `/welcome` redirects to `/`; guest cookie removed.
- [x] **T85 Voice input** · B — mic on the trip prompt, Explore search and packing list (Web Speech API, live interim text, per-language locale). Noise handling: browser noise suppression/echo cancellation, 120–4,000 Hz band filter, adaptive voice-activity detector (auto-stop after pause, give up on no speech), low-confidence phrases dropped. Pure logic tested in `src/components/voice/speech.test.ts`. Note: AGENTS.md lists voice input under "What NOT to build"; added at the user's explicit request (16 Dec).
- [x] **T86 Translate the whole site** · B — every page, the sidebar/header/footer, landing, dashboard, Settings, Passport, Seasons, Packing, Explore (tabs, map, search, swipe, spin, quiz, bucket list), sign-in/account screens, errors and page titles now read from `src/i18n/messages/site/*` in all six UI languages; state, city, month and region names translated; Indic fonts (Mukta, Baloo Tamma 2, Mukta Malar, Baloo Tammudu 2) in the font stacks. Atlas body text (descriptions, dishes, festivals, place names) and server-written reasons stay English for now, with a note on Explore.
- [x] **T87 Translate the Explore India atlas** · B — every state's capital, tagline, sights, dishes, festivals, fun fact, tip, city names and blurbs, languages and best-time months in Hindi, Marathi, Kannada, Tamil and Telugu (`src/i18n/atlas/*`). The server localizes the atlas per locale; ids, English city names and an `en` copy stay for search, seasons, packing and the quiz. The "atlas is English" note on Explore is gone. Server-written reasons stay English.
- [x] **T88 OxCode setup** · A — OxCode project skill (`.oxcode/skills/smartjourney-rules/SKILL.md`), project memory (`.oxcode-memory/project.md`), `docs/OXCODE.md`, README tooling credit; `.oxcode/scratch/` ignored. Dev tooling only: no app code, styling or env changes.
- [x] **T89 Visual README** · D — animated SVG header and pipeline (`docs/assets/readme/*.svg`, CSS-only, off under reduced motion), demo GIFs of the hero journey and Explore swipe deck, light/dark screenshots that follow the reader's GitHub theme, and collapsible sections for setup, deploy, data, docs and hackathon facts. README and `docs/assets/readme/` only.
