# SmartJourney AI — Plan → Move → Match

**The neutral, budget-first travel referee for everyday India.** SmartJourney ranks metro, bus, auto, cab and walking by rupees, minutes, estimated traffic and CO2, explains *why* it picked one, and finds someone on the same leg to split the fare with. You can ask in Hinglish.

> *"They sell you the flight and hotel. Maps shows you routes. We referee the ₹40-vs-₹180 decisions you make six times a day once you land, we tell you why, and we find someone on your leg to split it with."*

Built for **Rack It Up 2026** (48-hour online hackathon by Rack'Em / Karma Enterprises) · Theme: **AI for Everyday India**

> **Status: MVP built (12 Dec 2026).** Plan, Move and Match work end to end, with or without an LLM key (rule-based fallbacks). Deploys to Vercel with zero config. The live link, video and deck will be added here.

---

## The problem

Travellers in India use several apps for one trip, and none of them answers the small daily question: *"Metro, bus, auto or cab — which is cheapest, fast enough and safe at 10 pm, and why?"* Every operator app shows its own inventory. Maps shows routes, but it doesn't weigh your budget, the time of day, safety and CO2 together across operators. Cheap, safe options are hardest to find for students and solo women. The original brief is in [docs/PROBLEM_STATEMENT.md](docs/PROBLEM_STATEMENT.md).

Meet **Priya**: 20, a student from Indore, landing at Bengaluru airport at 9:40 pm with ₹3,000 for two days.

## Features

| Module | What it does | 48h scope |
|---|---|---|
| **Move: Transport Companion** (hero) | A deterministic TypeScript scorer ranks walk, metro, bus, auto and cab, plus combinations such as bus + last-mile auto. It uses official tariffs where available, OSRM durations scaled by time-of-day traffic, and CO2 per mode. Penalties apply for long walks at night and for rain. The LLM only parses the request and writes a one- or two-sentence reason from the scorer's numbers. | **Solid** |
| **Plan: Trip Planner** | The LLM writes a thin, structured JSON itinerary. Code recomputes every cost and total and checks business rules. A **budget slider** re-optimises the legs live and shows a diff, e.g. "swapped cab → metro on day 2, saved ₹420". | **Solid** |
| **Match: Companion Matcher** | "Split the ride, not your safety." It finds people on the **same leg** within ±20 min, using seeded fictional profiles. Hard filters (18+, opt-in same-gender) run before similarity scoring. It shows the per-head fare and has safety-by-design UI: first name only, masked connect, public pickup points, share-trip and report/block. | **Thin** |
| Hinglish input, CO2 badge, map | Polish | Polish / last |
| Voice, offline mode, emergency assistant, live replanning, KYC | Not built in the hackathon | **Roadmap** |

Design rule: **code owns every rupee, minute and gram of CO2. The LLM only translates intent in and explanations out.**

## Hackathon facts

| | |
|---|---|
| Build window | **Fri 11 Dec 2026 18:00 → Sun 13 Dec 2026 18:00 IST**, online |
| Our submit target | **Sun 13 Dec, 17:00 IST** (we don't know if there is a grace period) |
| Judging | **30%** working deployed demo · **25%** impact · **25%** technical depth · **20%** presentation |
| Rules | Teams of 1–4. All code is written during the hackathon. OSS, APIs and AI tools are allowed. Pre-built projects are not. |
| After the hack | Panel review 14–15 Dec → top 10 per theme on 16 Dec → **semi-final resubmission by 17 Dec, 22:00** → finalists on 18 Dec → tech check on 19 Dec → **live Demo Day on Sun 20 Dec**. The app has to stay up until then. |
| Sponsor tracks | Not pursued (team decision, 12 Dec) |

**Submission checklist (Unstop):**
- [ ] Project name + theme (AI for Everyday India)
- [ ] Live deployed link
- [ ] Public code repository
- [ ] Demo video, ≤ 3 minutes
- [ ] Presentation (PPT/PDF) on the **official Rack It Up template** (a 10-slide maximum is *unverified*)

Full checklist: [docs/DEMO_AND_PITCH.md §5](docs/DEMO_AND_PITCH.md#5-unstop-submission-checklist-target-sun-13-dec-1700-ist-official-deadline-1800-grace-unconfirmed).

## Tech stack

- **Next.js** (App Router, TypeScript, Tailwind), a single app on **Vercel**. Route handlers run on the Node runtime.
- **Vercel AI SDK + Zod** for structured LLM output. Provider chain: Gemini / Groq / other → fallback → fixtures.
- **JSON seed data** in the repo for fares, speeds, CO2, landmarks and fictional profiles. No database by default.
- **OSRM** (FOSSGIS) for routing, with **openrouteservice** and haversine as fallbacks. **Photon / Nominatim** for geocoding, used sparingly. **Overpass** for building the seed data. **Open-Meteo** for rain.
- **react-leaflet** or **MapLibre + OpenFreeMap** for the map, loaded client-only.
- **Vitest** for the scorer and matcher. **`DEMO_MODE`** fixtures and **`/api/health`** for reliability.

## Repo structure

```
src/app/                 pages (/, /plan, /move, /match) + api/{health,parse,plan,plan/rebudget,transport,match,geocode}
src/features/planner/    itinerary prompt, validation, recompute, re-budget
src/features/transport/  fares, time, CO2, scorer (+ tests), grounded reason
src/features/matcher/    filters, score, split, explanation (+ tests)
src/lib/schemas/         Zod contracts (frozen)
src/lib/ai/client.ts     the only way to call an LLM
src/lib/geo/             OSRM/ORS/haversine, geocode, weather, cache
data/seed/<city>/        tariffs, speeds, landmarks, profiles
data/cache/, data/fixtures/
scripts/                 warm-cache, embed-seed, adaption/
docs/                    plan, architecture, data, demo, tasks, verify
```

## Getting started

```bash
# prerequisites: Node.js 20+ (22 recommended), pnpm 12
pnpm install
cp .env.example .env.local   # optional: add one LLM key; auth is optional until Supabase is configured
pnpm dev                     # http://localhost:3000
pnpm typecheck && pnpm lint && pnpm test
```

Pages: `/` (prompt), `/plan` (itinerary + budget slider + CO2), `/move` (ride comparison), `/match` (split the ride).
API: `GET /api/health`, `GET /api/landmarks`, `POST /api/parse`, `/api/plan`, `/api/plan/rebudget`, `/api/transport`, `/api/match` — contracts in `src/lib/schemas/`.

### Optional accounts and saved trips

Email/password sign-in uses Supabase Auth. Private itineraries are stored in Supabase Postgres with row-level security; trip planning still works without account setup. Follow [supabase/README.md](supabase/README.md), run the SQL migration, and set the two public Supabase values in .env.local. Never add the service-role key to the app.

### Deploy to Vercel

1. vercel.com → **Add New… → Project** → import `Rack-it-Up` from GitHub. Framework: Next.js (auto-detected); no build settings to change.
2. Optional env vars (Production + Preview): one of `GOOGLE_GENERATIVE_AI_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY` (plus `AI_PROVIDER` / `AI_MODEL` to pin one). Without a key the app runs in rule-based mode and says so in the UI.
3. Deploy. Every push to `main` redeploys; every PR gets a preview URL. Check `/api/health`.

- Live demo: _TBD_
- Health check: _TBD_/api/health
- Demo video: _TBD_
- Deck: _TBD_

### What's live, estimated and mocked (to be finalised)

| Data | Status |
|---|---|
| Routes and durations | OSRM, live with a committed cache. Traffic is an **estimate** (calibrated time-of-day multiplier). |
| Auto tariffs (Bengaluru, Delhi) | Official notified tariffs (as reported) |
| Metro fares | Reported slabs. Some zones are estimated and labelled "approx." |
| Bus and cab fares | **Estimated** ranges, labelled "~₹ est." |
| CO2 factors | Bus, auto and taxi are sourced. Metro is **estimated**. |
| Companion profiles | **Fictional demo data** |

Sources: [docs/DATA.md](docs/DATA.md).

## Docs index

| Doc | What's in it |
|---|---|
| [AGENTS.md](AGENTS.md) | Rules for humans and AI coding agents working in parallel (read first) |
| [CLAUDE.md](CLAUDE.md) | Claude Code notes (imports AGENTS.md) |
| [docs/PROJECT_REVIEW.md](docs/PROJECT_REVIEW.md) | Current state, known issues, next steps (review of 12 Dec 2026) |
| [docs/PLAN.md](docs/PLAN.md) | Positioning, scope and cut list, 48h timeline by role, milestones, risks, post-hack plan |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System diagram, module boundaries, API contracts, scoring formulas, LLM policy, external APIs, env vars, reliability checklist |
| [docs/DATA.md](docs/DATA.md) | India seed data (tariffs, fares, speeds, CO2) with sources and dates; seed file schemas |
| [docs/DEMO_AND_PITCH.md](docs/DEMO_AND_PITCH.md) | Priya story, 3-minute video script, deck outline, live-demo safeguards, submission checklist |
| [docs/TASKS.md](docs/TASKS.md) | Task board (T01–T55) with owners, dependencies and acceptance criteria |
| [docs/VERIFY.md](docs/VERIFY.md) | Everything to verify by hand, with where to check |
| [docs/PROBLEM_STATEMENT.md](docs/PROBLEM_STATEMENT.md) | Original problem statement |
| [reports/SmartJourney AI hackathon plan.md](reports/SmartJourney%20AI%20hackathon%20plan.md) | Synthesized research report (primary source for these docs) |
| [research_notes/](research_notes/README.md) | Raw research notes (taken from search snippets; verify before quoting) |

## Status

- [x] Research and planning complete (11 Dec 2026)
- [x] Scaffold, contracts, AI client with fallbacks (T01, T03, T04, T16)
- [x] Seed data, geo fallbacks, fares, scorer, grounded reason, `/api/transport` (M1)
- [x] Parser, planner, rebudget, matcher, all UI pages (M2, M3) — 123 unit tests
- [ ] Vercel production deploy + LLM key (T02)
- [ ] M5 demo-ready · M6 video + deck · M7 submitted

## Team & credits

| Role | Name |
|---|---|
| A: AI/backend | _TBD_ |
| B: Frontend | _TBD_ |
| C: Data/maps | _TBD_ |
| D: Pitch/demo | _TBD_ |

Data and services: © OpenStreetMap contributors (OSRM, openrouteservice, Nominatim, Photon, Overpass, map tiles) · Weather by [Open-Meteo](https://open-meteo.com/) (CC BY 4.0) · Map tiles: OpenFreeMap / OSM · Fare and emission sources are listed in [docs/DATA.md](docs/DATA.md).

License: _TBD_
