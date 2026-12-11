# SmartJourney AI — Final Build Plan (Rack It Up 2026)

> **Plan → Move → Match.** A neutral, budget-first travel referee for India: it ranks metro / bus / auto / cab / walk by rupees, minutes, traffic and CO2, says *why*, and finds someone on the same leg to split the fare with.

Sources: the synthesized report [`reports/SmartJourney AI hackathon plan.md`](../reports/SmartJourney%20AI%20hackathon%20plan.md) and the raw notes in [`research_notes/`](../research_notes/README.md). Research date: 11 Dec 2026. Items marked **UNVERIFIED** are tracked in [VERIFY.md](VERIFY.md).

---

## 1. Positioning

**One-liner (pitch):** *"They sell you the flight and hotel. Maps shows you routes. We are the neutral referee for the ₹40-vs-₹180 decisions you make six times a day once you land — we tell you why, and we find someone on your leg to split it with."*

**Theme:** **AI for Everyday India** (pick exactly one; the form asks for one theme and shortlisting is per theme — not "Open Innovation").

### What already exists (be fair on slide 3)

| Product | What it does well | What we did **not** find it doing |
|---|---|---|
| MakeMyTrip **Myra** (Aug 2025; Google Cloud add-ons Oct 2025) | Voice/text GenAI trip planning in English + Hindi; budget-constrained planning on Google Maps data | Intra-city, mode-by-mode ₹/time/CO2 comparison with a reason; companion cost-split |
| ixigo **TARA** (AI-native relaunch 14 May 2026) | Planning + booking in English, Hindi, **Hinglish**; Trip Mode | Same as above |
| **Gemini in Google Maps** (India, Nov 2025) / **Ask Maps** (Hindi + transit widget, Aug 2026) | 9 Indian languages; metro ticketing in Delhi, Bengaluru, Kochi, Chennai; real-time transit info | Weighing your ₹ budget, time-of-day safety and CO2 together across operators; same-leg matching — **UNVERIFIED absence, test hands-on** |
| **Namma Transit** (Namma Yatri, Bengaluru, Jul 2025), Tummoc, Mappls (Dec 2025), ONDC (25+ cities, 30+ buyer apps) | Multimodal routing / ticketing | Ranked, explained, CO2-aware comparison — **UNVERIFIED absence** |
| Tourlina, YokeTrip, SyncTrip, Hopsiko, Travel Buddy… | Buddy-finding by city / dates / interests, "verified" profiles | Matching on the **same transport leg** to split a fare |

**Claim discipline:** say "we found no Indian app that…", never "first ever". Say "safety-by-design", never "safe" or "verified". Say "ONDC-ready", never "ONDC-integrated". Say "est. traffic", never "live traffic".

### The three wedges that carry the pitch
1. **Grounded "why"** — the scorer computes every rupee/minute/gram; the LLM only explains the scorer's numbers.
2. **Budget-reactive** — drag the budget slider, legs swap live, a diff shows what changed and what it saved.
3. **Split the ride, not your safety** — same-leg companions turn a night cab into a per-head fare cheaper than the bus combo.

Hinglish input and the CO2 badge are polish (ixigo already ships Hinglish).

---

## 2. Scope

| Module | Level | In scope (48h) | Explicitly out |
|---|---|---|---|
| **Move — Transport Companion** | **SOLID (hero)** | Deterministic TS scorer over walk / metro / bus / auto / cab (+ combos like bus + last-mile auto); fares from seeded tariffs; OSRM durations × time-of-day traffic multiplier; CO2 per mode; night-safety & rain penalties; LLM parses request + writes 1–2 sentence reason; template fallback | Live traffic, ticketing, GTFS routing, bike taxis in Bengaluru (banned since 16 Jun 2025) |
| **Plan — Trip Planner** | **SOLID** | LLM → flat structured JSON itinerary (Zod); costs and totals recomputed in code; business checks (day count = request; total ≤ 1.1 × budget); budget slider → deterministic re-budget + diff | Hotel/flight booking, real-time replanning, rich POI discovery |
| **Match — Companion Matcher** | **THIN** | ~40 seeded fictional profiles; hard filters (same leg, ±20 min window, 18+, opt-in same-gender) → similarity score; per-head split; masked connect, share-trip, report/block UI | Real accounts, KYC/DigiLocker (roadmap), chat backend, live location |
| Hinglish parsing | Polish | Parser prompt + few-shot (optionally Adaption-built) | Voice |
| CO2 badge | Polish | Trip total vs all-cab baseline | Certified carbon accounting |
| Map | Last | react-leaflet *or* MapLibre + OpenFreeMap, client-only | Turn-by-turn nav |
| Voice, offline, emergency assistant, live replanning, translation, expense tracker | **ROADMAP ONLY** | Slide 10 mention | Everything |

**Hero city:** Bengaluru. **Delhi** only if M3 is done early — otherwise hold it back as a semi-final "what changed" item.

### Cut list (in cut order if we fall behind)
1. Map (list view must be fully usable without it).
2. Open-Meteo rain penalty.
3. Live geocoding search (keep seeded landmark picker).
4. Matcher embeddings (Jaccard on tags is fine).
5. Adaption fine-tune (keep eval-set / few-shot path, or drop the track).
6. LLM itinerary (fall back to a fixture + seeded template itinerary; transport scorer and slider still work).

Never cut: scorer, comparison card with reason, budget slider diff, same-leg split, `/api/health`, DEMO_MODE fixtures.

---

## 3. Roles

| Role | Owns (folders) | Primary jobs |
|---|---|---|
| **A — AI/backend** | `src/lib/ai/`, `src/lib/schemas/` (steward), `src/features/planner/`, `src/app/api/*` thin handlers | Scaffold + deploy, schemas, provider chain, parser, reason, itinerary, DEMO_MODE, health, rate limit |
| **B — Frontend** | `src/app/(pages)`, `src/components/` | UI shell, comparison card, planner view, budget slider + diff, matcher UI, safety UI, map (last), mobile polish |
| **C — Data/maps** | `data/seed/`, `data/cache/`, `src/lib/geo/`, `src/features/transport/` | Seed tariffs/speeds/CO2/landmarks, OSRM/ORS client + cache, fare functions, **scorer + tests**, re-budget algorithm, weather |
| **D — Pitch/demo** | `src/features/matcher/`, `data/seed/*/profiles.json`, `scripts/adaption/`, deck/video | Verification sweep, Adaption track, competitor screenshots, matcher (thin, agent-assisted), video, deck, Unstop submission |

With fewer than 4 people: merge C into A first, then D into B. Each person can drive coding agents inside their own folders (see [AGENTS.md](../AGENTS.md)).

---

## 4. 48-hour timeline (IST)

Build window: **Fri 11 Dec 2026 18:00 → Sun 13 Dec 2026 18:00**. Our submit target: **Sun 17:00** (cutoff grace is unconfirmed).
Task IDs refer to [TASKS.md](TASKS.md).

| Window (IST) | A — AI/backend | B — Frontend | C — Data/maps | D — Pitch/demo | Exit criterion |
|---|---|---|---|---|---|
| **Fri 18:00–19:00** | Create app code *after 18:00*; scaffold Next.js + TS + Tailwind + Vitest (T01) | Wireframe the 4 screens on paper; agree UI kit | Start seed JSON for Bengaluru tariffs (T08) | Adaption referral sign-up + find workshop time; download official deck template; pick theme (T06, T07) | Repo builds locally |
| **Fri 19:00–21:00** | Vercel prod deploy + `/api/health` (T02, T03); draft schemas (T04) | App shell, routes, footer attribution, "est." badge (T05) | Speeds, traffic multipliers, CO2 (T09); landmarks (T10) | Run [VERIFY.md](VERIFY.md) "tonight" items; start profiles (T11) | **M0: production URL live** |
| **Fri 21:00–00:00** | **Freeze schemas** with C review (T04); AI client provider chain (T16) | Comparison card against fixture data (T21 part 1) | Geo lib: OSRM client, throttle, cache, ORS + haversine fallback (T12); fare functions + tests (T14) | Profiles done (T11); Adaption "invent" job design (T41) | Schemas merged to `main` |
| **Sat 00:00–03:00** | Parser route `/api/parse` (T18) | Planner view skeleton (T23 part 1) | **Scorer + unit tests** (T15); cache demo OD routes (T13) | Sleep | **M1: scorer ranks 5 modes for Airport → Indiranagar** |
| **Sat 03:00–09:00** | Sleep | Sleep | Sleep (until 06:00), then rebudget algorithm (T25) | Adaption invent/expand run; parser eval set (T41, T42) | Adaption run ID + dataset saved (or NO-GO logged) |
| **Sat 09:00–12:00** | `/api/transport` + reason w/ template fallback (T19, T20) | Wire comparison card to live API (T21) | Pair with A on T19; verify fares vs BMRCL/BMTC sites | **Adaption GO/NO-GO #1** (§7); competitor hands-on screenshots (T43) | Hero step 2 works on prod |
| **Sat 12:00–15:00** | `/api/plan` itinerary + code validation (T22); hero fixtures v1 (T24) | Planner view wired (T23) | CO2 calc + trip baseline (T30 data side) | Matcher filters + score + tests (T27) | **M2: hero steps 1–2 work end-to-end on prod** |
| **Sat 15:00–18:00** | `/api/plan/rebudget` route (T25 handler) | Budget slider + diff (T26) | Support rebudget edge cases; Delhi seed only if ahead | `/api/match` + split math (T28) | Slider diff visible on prod |
| **Sat 18:00–21:00** | Match explanation via AI client (T28 assist) | Matcher UI + safety UI (T29); CO2 badge (T30) | Open-Meteo rain penalty (T31) | Deck skeleton on official template (T47 part 1) | **M3: hero steps 3–5 work on prod** |
| **Sat 21:00–Sun 00:00** | Rate limiting (T36); Adaption wire-in if GO (T44) | Map, client-only (T32) | Landmark search (T33, optional) | **Adaption GO/NO-GO #2** (fine-tune); before/after eval (T45) | Eval number recorded (if GO) |
| **Sun 00:00–03:00** | Hinglish polish / parser eval pass (T35) | Mobile polish | Fallback drill prep (T39) | Sleep | **M4: feature freeze 03:00** — after this, bug fixes only |
| **Sun 03:00–06:00** | Sleep | Sleep | DEMO_MODE fixture + cache check for 3 prompts (T37 assist) | Video script final, shot list (T46 prep) | — |
| **Sun 06:00–10:00** | DEMO_MODE (T37); fallback drill (T39) | Bug bash phone + laptop (T38) | Bug bash; README data table (T40 assist) | README + live/estimated/mocked table (T40) | **M5: clean run-through on phone + laptop on prod** |
| **Sun 10:00–14:00** | On-call fixes (small PRs only) | Screen recordings for video | Deck numbers/formula slide check | Record + edit ≤3-min video; deck (T46, T47) | **M6: video uploaded, deck exported to PDF** |
| **Sun 14:00–17:00** | Freeze `main`, tag, final prod check (T48) | Final click-through | Final click-through | **Submit on Unstop** (T49) | **M7: submitted by ~17:00** |
| **Sun 17:00–18:00** | Buffer. Do **not** push to `main`. | | | Screenshot submission confirmation | — |

Sleep rule: everyone gets ≥5 h across the window; never two of {A, C} asleep during M2–M3.

---

## 5. Milestones & definition of done

| # | Due (IST) | Definition of done |
|---|---|---|
| **M0 Skeleton live** | Fri 21:00 | Prod URL loads; `/api/health` returns `{ok, provider, demoMode, commit}`; env vars set in Vercel; preview deploys on PRs; AGENTS.md rules adopted |
| **M1 Contracts + data + scorer** | Sat 03:00 | Schemas frozen on `main`; Bengaluru seed JSON validates against its schema; scorer returns ranked walk/metro/bus/auto/cab for Airport → Indiranagar with ₹ ranges, minutes, CO2; ≥8 scorer unit tests green; OSRM responses for demo OD pairs cached in repo |
| **M2 Hero steps 1–2** | Sat 15:00 | On prod: Priya's Hinglish prompt → valid constraints → itinerary whose totals are code-recomputed; tap a leg → ranked comparison card with grounded reason; kill the LLM key → template reason + fixture itinerary + "offline mode" badge, no error screen |
| **M3 Hero steps 3–5** | Sat 21:00 | On prod: budget ₹3,000 → ₹1,800 swaps legs and shows a ₹ diff; matcher shows ≥2 same-leg companions within ±20 min with per-head split; women-only toggle filters correctly; CO2 badge vs all-cab baseline |
| **M4 Feature freeze** | Sun 03:00 | No new features after this; open PRs either merged or closed |
| **M5 Demo-ready** | Sun 10:00 | DEMO_MODE serves the 3 hero prompts in <1 s; full journey works on a phone and a laptop; fallback drill passed (no LLM key, OSRM blocked); README getting-started filled |
| **M6 Assets** | Sun 14:00 | Video ≤ 3:00 uploaded (link works logged-out); deck on official template exported to PDF |
| **M7 Submitted** | Sun 17:00 | Unstop form submitted with name, theme, live link, public repo, video, deck; confirmation screenshotted; `main` tagged |

---

## 6. Risks & mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| LLM free quota exhausted / 429 on stage (free Gemini Flash ≈ 20 RPD per third-party measurement, Sep–Nov 2026; limits are per project) | High | High | Develop on Flash-Lite or Groq; provider chain + fixture fallback; **$5–10 paid credit** on one provider for the final 12 h and demo days; per-IP rate limit; DEMO_MODE |
| OSRM demo server down / blocks us (≤1 req/s, no uptime guarantee) | Medium | High | Throttle to 1 rps server-side, cache demo pairs as JSON in repo, ORS fallback (2,000/day, 40/min), haversine × detour fallback |
| Schema drift between features breaks integration | Medium | High | Schemas frozen at Fri ~midnight; changes only via announced PR; A is steward |
| Itinerary hallucinated prices / wrong day count | High | Medium | Costs from seed + code recompute; business checks; one retry with validation error; fixture fallback |
| Leaflet SSR crash ("window is not defined") | Medium | Medium | `next/dynamic(..., { ssr: false })` inside a client component; map built last; list view never depends on it |
| Seed fares wrong/outdated (Bengaluru metro 2026 revision conflicting; Delhi 12–21 km slab unconfirmed) | Medium | Medium (judges are engineers) | `estimated: true` → "~₹ est." in UI; sources tooltip; verify on BMRCL/DMRC calculators |
| Competitor (Ask Maps) already does it | Medium | High (impact claim) | Hands-on test + screenshots before deck; phrase claims as "we found no…" |
| Pre-hack material questioned | Low | High | Only docs/plans/research exist pre-start; all code written after 18:00 Fri with frequent commits; ask organizers if committing seed data or designs (UNVERIFIED rule) |
| Deployment dies between 13 and 20 Dec | Low | High | Vercel (no sleeping backend); no Render; Supabase avoided (pauses after ~1 week idle) — if used, touch it 17 and 19 Dec; daily `/api/health` check |
| Late submission / Unstop issues | Medium | Critical | Submit by 17:00; all links tested logged-out by 16:30 |
| Adaption burns hours with nothing to show | Medium | Medium | Two go/no-go gates (§7); never on the demo critical path |
| Matcher looks like "Tinder for travel" / safety backlash | Medium | Medium | Same-leg framing; first name + college only; masked connect; public pickup points; "safety-by-design"; KYC as roadmap |

---

## 7. Adaption track (optional, "Best Use of Adaption")

Prize: **$1,000 credits per member** (+ goodies, within a **$3,050+/member** package). Everyone who submits reportedly gets **$1,250** Adaption credits (Eventopia says $250 + 3 months Premium — conflicting). Claiming reportedly requires signing up via the **event referral link before the workshop** and **attending the workshop** ("a must" per Unstop). Workshop time: **unknown — check tonight**. No rubric was published; our inference is that token use loses.

**Genuine use = Adaption-built data that measurably changes the product:**
1. **Invent a dataset** (Python SDK `adaption`): Hinglish/English commute & trip requests → the exact `Constraints` JSON our parser emits (origin, destination, budget INR, time of day, safety preference, party size…).
2. **Adapt/Expand** toward the long tail: tier-2 cities, night travel, women-solo, very low budgets, code-mixed spelling. Use `estimate=True` first (Expand ≈ 1 credit / 100 rows).
3. **Use it — cheap path (default):** hold out an **eval set** (e.g. 150 rows) and a **few-shot bank**; report parser exact-match / field-level accuracy before vs after few-shot.
4. **Use it — ambitious path:** fine-tune a small parser via **Together AI** and serve it behind the same provider interface in `src/lib/ai/client.ts`.
5. Commit SDK scripts in `scripts/adaption/` during the window; show run IDs and the before/after number in the video and on slide 9.

| Gate | When | GO if | NO-GO action |
|---|---|---|---|
| **#0 Eligibility** | Fri 21:00 | Referral sign-up done; workshop time known and attendable | Note in VERIFY.md; continue but deprioritize |
| **#1 Dataset** | **Sat 09:00** | Credits present, invent run completed with ≥300 usable rows, D has ≤4 h more to spend | Drop the track; D moves to matcher/pitch full-time |
| **#2 Fine-tune** | **Sat 21:00** | Eval-set path already working + Together AI fine-tune access confirmed + job can finish by Sun 03:00 | Ship few-shot + eval only; hold fine-tune for semi-final change note |

Rule: the live demo **never** depends on an Adaption run or fine-tune finishing.

---

## 8. Post-hackathon phase (the app must live until 20 Dec)

| Date (IST) | Event | Our actions |
|---|---|---|
| Sun 13 Dec, 18:00 | Window closes | Tag `submission-2026-12-13`; prod stays on that tag |
| Mon 14 – Tue 15 Dec | Panel review | **Do not break prod.** Daily `/api/health` + hero click-through. Keep paid LLM credit topped up. Work only on a `semifinal` branch with preview deploys. (Whether the repo may change after the deadline is **UNVERIFIED** — ask organizers.) |
| Wed 16 Dec, 10:00 | Top 10 per theme announced | If shortlisted: execute semi-final plan immediately |
| **Thu 17 Dec, 22:00** | **Semi-final resubmission**: updated live link, repo, video, deck (official template), short change note | Submit by 20:00. Candidate "what changed" items (pick 2–3): **Delhi as second city**; **Adaption fine-tuned parser** with eval delta; voice output (TTS of the recommendation); live landmark search; map polish; fixes from panel feedback |
| Fri 18 Dec, 20:00 | 25 finalists (top 5/theme) | If finalist: rehearse live demo |
| Sat 19 Dec | Tech check; slot by email | Run tech check from the same machine/network; confirm DEMO_MODE fallback; touch Supabase if used |
| **Sun 20 Dec** | **Live online Demo Day**; winners by 21:00 | Demo from prod URL with DEMO_MODE ready; backup: recorded video + local `pnpm dev` |

---

## 9. Hero demo journey (shared by video, deck and live demo)

*Priya, 20, a student from Indore, lands at Bengaluru airport at 9:40 pm with ₹3,000 for two days.* Full script in [DEMO_AND_PITCH.md](DEMO_AND_PITCH.md).

1. Types *"Kal Bangalore ghoomna hai, budget 3000, raat ko safe travel chahiye"* → 2-day plan within budget.
2. Taps "Airport → Indiranagar hostel" → ranked metro / airport bus / auto / cab / walk with reason.
3. Drags budget to ₹1,800 → legs swap, savings diff.
4. Two women students on the same leg within 20 min → per-head cab fare beats the bus combo.
5. Trip CO2 badge vs all-cab baseline.

All on-screen numbers must come from the scorer at demo time — never hard-coded in slides that contradict the app.
