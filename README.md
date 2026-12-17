# SmartJourney AI — Plan → Move → Match

**The neutral, budget-first travel referee for everyday India.** SmartJourney ranks metro, bus, auto, cab and walking by rupees, minutes, estimated traffic and CO2, explains *why* it picked one, and finds someone on the same leg to split the fare with. You can ask in Hinglish.

> *"They sell you the flight and hotel. Maps shows you routes. We referee the ₹40-vs-₹180 decisions you make six times a day once you land, we tell you why, and we find someone on your leg to split it with."*

Built for **Rack It Up 2026** (48-hour online hackathon by Rack'Em / Karma Enterprises) · Theme: **AI for Everyday India**

> **Status: MVP built (13 Dec 2026).** Plan, Move and Match work end to end, with or without an LLM key (rule-based fallbacks). Deploys to Vercel with zero config. The live link, video and deck will be added here.
>
> **Semi-final upgrade (16 Dec 2026):** new **Explore India** — all 28 states and 8 union territories, 190+ cities and places, an interactive tile map, a drag-to-swipe city deck, a flick-to-spin trip wheel, a guess-the-state quiz and a drag-to-rank bucket list. **Move now works in all 11 seeded cities**, Plan refuses uncovered places honestly (“Shimla isn't covered yet”) instead of silently planning Bengaluru, and the whole UI has click, drag and scroll motion (respecting reduced-motion). No new dependencies.
>
> **No login or accounts.** Nothing is stored server-side; companion profiles are fictional demo data. Verified sign-in (college email OTP, DigiLocker) is on the roadmap.

---

> **Update (16 Dec, later):** a left sidebar with every section (collapsible; slide-in menu on phones), a Back button with breadcrumbs on every page, a welcome screen on first visit (Register / Sign in / Continue with Google / Explore as guest), **Google sign-in** (OAuth 2.0 + PKCE, no SDK), per-user data sync (`GET/PUT /api/me`: bucket list, passport, packing list, quiz best, home city), and four new pages: `/dashboard`, `/seasons` (where to go each month), `/passport` (stamp states, earn badges) and `/packing` (adaptive checklist). Made by **Team SuperNova**.
>
> **Front page (16 Dec):** opening the link now shows a full landing page at `/welcome` — the SmartJourney AI wordmark, what the app does and every benefit, a tap-to-explore ride sample, an Explore India map, FAQ, and **Sign up / Log in / Continue with Google / Continue as guest** right there, with the **language picker and light/dark toggle** in its top bar. Also new: **Settings** (`/settings`: theme incl. follow-device, language, reduce animations, compact sidebar, home city, export/clear data, deployment status), **Save trip** on plans (synced, listed on the dashboard), and `google` in `/api/health`. Vercel status and the 5-minute Google setup: [docs/DEPLOY_SETUP.md](docs/DEPLOY_SETUP.md).
>
> **Later on 16 Dec:** the site's address (`/`) now always opens the landing page; the app's home moved to `/home` (`/welcome` redirects to `/`). **Voice input** 🎙️ on the trip box (Plan and Home), the Explore search and the packing list: speak in English, Hinglish or an Indian language, see the words appear live, review, then send. Background noise is handled with the browser's noise suppression and echo cancellation, a speech-band filter and a voice-activity detector that learns the room's noise and stops after a pause (`src/components/voice/`). Uses the browser's Web Speech API (Chrome, Edge, Safari) — no new dependencies, no keys.

## The problem statement :

A traveller in India uses several apps for one trip, and none of them answers the small daily question: *"Metro, bus, auto or cab — which is cheapest, fast enough and sensible at 10 pm, and why?"* Every operator app shows its own inventory. Maps shows routes, but it doesn't weigh your budget, the time of day, safety and CO2 together across operators. Cheap, safe options are hardest to find for students and solo women. The original brief is in [docs/PROBLEM_STATEMENT.md](docs/PROBLEM_STATEMENT.md).

Meet **Priya**: 20, a student from Indore, landing at Bengaluru airport at 10 pm with ₹3,000 for two days.

## Features

| Module | What it does | 48h scope |
|---|---|---|
| **Move: Transport Companion** (hero) | A deterministic TypeScript scorer ranks walk, metro, bus, auto and cab, plus combinations such as bus + last-mile auto. It uses official tariffs where available, OSRM durations scaled by time-of-day traffic, and CO2 per mode. After 21:00, long walks are excluded and late buses rank lower; rain adds a penalty. The LLM only parses the request and writes a one- or two-sentence reason from the scorer's numbers. | **Solid** |
| **Plan: Trip Planner** | The LLM writes a thin, structured JSON itinerary. Code recomputes every cost and total and checks business rules. A **budget slider** re-optimises the legs and shows a diff, e.g. "Upgraded Airport bus + auto → Cab (app) on day 1: 33 min faster for ₹1,135 more". | **Solid** |
| **Match: Companion Matcher** | "Split the ride, not your safety." It finds people on the **same leg** within ±20 min, using seeded fictional profiles. Hard filters (18+, opt-in same-gender) run before similarity scoring. It shows the per-head fare and has safety-by-design UI: first name only, masked connect, public pickup points, share-trip and report/block. | **Thin** |
| **Explore India** (`/explore`) | Every state and UT with capital, languages, best season, food, festivals, a fun fact, travel tips (permits/advisories) and 4–8 cities each. Tile-map cartogram with keyboard navigation, instant search (“biryani” → Telangana, “bombay” → Mumbai), **swipe deck** (drag right to save), **spin wheel** (drag-fling with momentum), **quiz** (dish → festival → landmark clues, 3/2/1 points, best score saved), **bucket list** (drag to reorder, saved on the device). Cities we price link straight into Plan and Move. | **New** |
| **Honest coverage guard** | Plan names an uncovered place (“3 days in Shimla”) → `422 city_not_covered` with the state and nearest covered cities, shown as a friendly card with “Explore Himachal Pradesh →” and one-tap covered-city plans. | **New** |
| **Move in 11 cities** | City chips (Bengaluru, Delhi, Mumbai, Hyderabad, Chennai, Kolkata, Jaipur, Agra, Varanasi, Goa, Mysuru), city-aware landmarks and defaults, and race-bar charts of fare and door-to-door minutes. Compare links from a Delhi plan now open Delhi. | **New** |
| Hinglish input, CO2 badge, map | Polish | Polish / last |
| Voice, offline, emergency assistant, live replanning, translation, KYC | Not built in the hackathon | **Roadmap** |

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

## How it works

0. **Explore:** browse India state by state, play the swipe/spin/quiz games, and save places. Cities with priced rides open straight into Plan.
1. **Parse:** your sentence (English or Hinglish) becomes structured constraints (origin, destination, days, budget, start time, night rules). An LLM does this when a key is set; otherwise a rule-based parser.
2. **Plan:** an LLM (or a template) picks places from our seeded list; code prices every leg and activity, adds the totals and fits the plan to your budget.
3. **Move:** a tested TypeScript scorer ranks every way to make a leg on fare, minutes, estimated traffic, walking and CO2, with night rules after 21:00. The reason text is written only from the scorer's numbers.
4. **Re-budget:** the slider swaps rides greedily (best ₹ per minute) and shows exactly what changed. No LLM.
5. **Match:** fictional profiles on the same leg within ±20 min pass hard filters (18+, opt-in same-gender), get scored, and the fare is split per head (auto 3 seats, cab 4).

## Tech stack

- **Next.js** (App Router, TypeScript, Tailwind), a single app on **Vercel**. Route handlers run on the Node runtime.
- **Vercel AI SDK + Zod** for structured LLM output. Provider chain: Gemini / Groq / OpenAI / OpenRouter → fallback provider → rule-based fallback (parse fixtures in `DEMO_MODE`).
- **JSON seed data** in the repo for Bengaluru fares, speeds, CO2, landmarks, places and fictional profiles. No database.
- **OSRM** (public FOSSGIS server) for routing on Move, with a committed cache and haversine × detour as fallbacks. Plan and re-budget always route offline (cache or haversine). **Open-Meteo** for rain.
- **react-leaflet** with OpenStreetMap tiles (`tile.openstreetmap.org`), loaded client-only.
- **Motion without libraries:** CSS keyframes, scroll-driven animations (`animation-timeline`, inside `@supports`), pointer events for every drag (swipe, wheel fling, bucket reorder), `useSyncExternalStore` over `localStorage`. All motion is disabled under `prefers-reduced-motion`.
- **Vitest** for pure logic. **`DEMO_MODE`** and **`/api/health`** for reliability.
- **[OxCode](https://www.oxcode.ai/)** AI coding agent for development (project skill in `.oxcode/skills/`, memory in `.oxcode-memory/`). See [docs/OXCODE.md](docs/OXCODE.md).

## Repo structure

```
src/app/                 pages (/, /explore, /plan, /move, /match) + api/{health,landmarks,parse,plan,plan/rebudget,transport,match,explore}
src/features/explore/    India atlas loader + schema, search ranking, coverage guard (+ tests)
src/components/explore/  tile map, state panel, swipe deck, spin wheel, quiz, bucket list
src/components/motion/   click sparks, tilt cards, count-up, confetti
src/features/planner/    itinerary prompt, validation, recompute, re-budget
src/features/transport/  fares, time, CO2, scorer (+ tests), grounded reason
src/features/matcher/    filters, score, split, explanation (+ tests)
src/lib/schemas/         Zod contracts (frozen)
src/lib/ai/client.ts     the only way to call an LLM
src/lib/geo/             OSRM, committed cache, haversine, weather, warm-cache CLI (warmCache.ts)
data/seed/<city>/        tariffs, landmarks, places (11 cities); profiles (Bengaluru)
data/india/atlas.json    36 states/UTs, 190+ cities: facts, food, festivals, tips, tile-map grid
data/cache/osrm/         committed road routes for all landmark pairs (OSRM)
data/fixtures/           parse fixtures for DEMO_MODE
docs/                    plan, architecture, data, demo, tasks, verify
```

## Getting started

```bash
# prerequisites: Node.js 20+ (22 recommended), pnpm 10
pnpm install
cp .env.example .env.local   # optional: add ONE LLM key; the app works without any
pnpm dev                     # http://localhost:3000
pnpm typecheck && pnpm lint && pnpm test
```

Pages: `/` (prompt), `/explore` (India atlas + games; `?state=kerala`, `?tab=swipe|spin|quiz|bucket`), `/plan` (itinerary + budget slider + CO2), `/move` (ride comparison), `/match` (split the ride).
API: `GET /api/health`, `GET /api/landmarks`, `GET /api/explore` (`?q=`, `?region=`, `?state=`), `POST /api/parse`, `/api/plan`, `/api/plan/rebudget`, `/api/transport`, `/api/match` — contracts in `src/lib/schemas/`.

### Optional accounts

Use `/signup` to create a username and password, or `/login` to sign in. Plan, Move and Match are available to guests. For local testing, run `mkdir -p .data` and set `AUTH_DATABASE_URL=file:./.data/accounts.db` in `.env.local`. The app creates the tables on first use.

On Vercel, set `AUTH_DATABASE_URL` to a hosted libSQL/Turso database URL and `AUTH_DATABASE_TOKEN` to its server-side token. Use a separate database for previews. Accounts stay unavailable when the database settings are missing. Password reset and email recovery are outside this flow.

### Deploy to Vercel

The app deploys as-is: no `vercel.json` and no build settings to change. It builds with `vercel build` and runs on Node 22. Every external call has a timeout and an offline fallback, so a deploy with **no environment variables at all** works: rule-based parsing, template explanations, straight-line routing when OSRM is down, and accounts switched off.

1. vercel.com → **Add New… → Project** → import `Rack-it-Up` from GitHub. Framework: Next.js (auto-detected). Leave the build, output and install commands at their defaults; pnpm is detected from the lockfile.
2. Under **Settings → Environment Variables**, add what you need for **Production** and **Preview**. Never prefix these with `NEXT_PUBLIC_`.

   | Variable | Needed? | What it does |
   |---|---|---|
   | `GOOGLE_GENERATIVE_AI_API_KEY` / `GROQ_API_KEY` / `OPENAI_API_KEY` / `OPENROUTER_API_KEY` | Optional, one or two | Turns on live AI parsing and explanations. Without one, the UI says "AI offline — rule-based mode". |
   | `AI_PROVIDER`, `AI_MODEL`, `AI_FALLBACK_PROVIDER`, `AI_FALLBACK_MODEL` | Optional | Pin a provider/model and a fallback. Empty means the first key found. |
   | `AI_TIMEOUT_MS` | Optional | LLM timeout, default `18000`. |
   | `AUTH_DATABASE_URL` + `AUTH_DATABASE_TOKEN` (or `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN`) | Optional, for sign-in | A hosted libSQL/Turso database (`libsql://…` URL and its token). The `TURSO_*` names, which Turso's Vercel integration creates, also work; `AUTH_*` wins if both are set. A `file:` URL is ignored on Vercel because its disk is read-only, so accounts stay off. |
   | `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` | Optional, for "Continue with Google" | OAuth client (Web application) from Google Cloud Console. Add `https://<your-domain>/api/auth/google/callback` as an authorised redirect URI. Needs the accounts database too; without these the Google button shows "not set up yet". |
   | `AUTH_URL` | Optional | Fixed public URL used for the Google redirect (e.g. production domain); defaults to the request's own origin. |
   | `DEMO_MODE` | Optional | `true` serves saved fixture answers with no LLM calls, a safe mode for a live demo. |
   | `RATE_LIMIT_PER_10MIN` | Optional | Per-IP API limit, default `60`. Sign-in attempts are capped at 10. |
   | `OSRM_BASE_URL`, `ORS_API_KEY`, `GEOCODER_USER_AGENT` | Optional | Routing overrides. The defaults use the public OSRM server. |

3. **Accounts (optional):** create a database with the [Turso CLI](https://docs.turso.tech/cli/introduction): run `turso db create smartjourney`, then `turso db show smartjourney --url` for `AUTH_DATABASE_URL` and `turso db tokens create smartjourney` for `AUTH_DATABASE_TOKEN`. The tables are created on first use. Give Preview a separate database.
4. Deploy. Every push to `main` redeploys production; every PR gets a preview URL.
5. **After each deploy**, check:
   - `/api/health` returns `ok: true`, the provider you expect (or `null` for rule-based mode), `accounts: true` if you configured Turso, and the deployed `commit`.
   - The hero journey: on `/`, pick "Airport to Indiranagar at 10 pm…" → **Plan** shows ₹3,000 or less → **Compare** opens Move with "Our pick" → **Match** finds ride partners.
   - `/signup` creates an account and `/account` shows it (only if accounts are on).
   - The dark-mode toggle and language picker persist after a reload.

### Data sources: what's live, estimated and mocked

Every price comes from the seed JSON in `data/seed/bengaluru/` (sources in [docs/DATA.md](docs/DATA.md)), and the app labels estimates **"~₹ est."**. The only external calls are free, keyless APIs: OSRM (routing on Move), Open-Meteo (rain) and OSM tiles (map), plus an optional LLM. Each has a timeout and an offline fallback.

| Data | Status |
|---|---|
| Routes and durations | **Real road distances and drive times** from OpenStreetMap (OSRM) for all 1,260 pairs of the 36 Bengaluru landmarks, committed in `data/cache/osrm/bengaluru.json`, so Plan, re-budget and Move use them with no network call. Refresh with `pnpm dlx tsx src/lib/geo/warmCache.ts --all` (one OSRM table request). Off-landmark points use live OSRM, else straight-line × detour. Traffic is an **estimate** (calibrated time-of-day multiplier), labelled "est. traffic". |
| Auto tariffs (Bengaluru) | Official notified tariff (as reported); still "~₹ est." on straight-line distances. Not offered for airport legs. |
| Metro fares | Reported slabs. Some zones are estimated and labelled "approx." |
| Bus and cab fares | **Estimated** ranges, labelled "~₹ est.". Airport cabs include an estimated ₹200 toll and pickup fee. |
| CO2 factors | Bus, auto and taxi are sourced. Metro is **estimated**. |
| Companion profiles | **Fictional demo data** (Bengaluru only) |
| Explore India atlas | General travel information written for the demo (capitals, languages, seasons, food, festivals); city coordinates are **approximate** and used only for straight-line “km from home”. Not used for any fare. |

Sources: [docs/DATA.md](docs/DATA.md).

## Docs index

| Doc | What's in it |
|---|---|
| [AGENTS.md](AGENTS.md) | Rules for humans and AI coding agents working in parallel (read first) |
| [CLAUDE.md](CLAUDE.md) | Claude Code notes (imports AGENTS.md) |
| [docs/OXCODE.md](docs/OXCODE.md) | Building with OxCode: install, project skill and memory, example tasks |
| [docs/PROJECT_REVIEW.md](docs/PROJECT_REVIEW.md) | Current state, known issues, next steps (review of 12 Dec 2026, fixes marked with PR numbers) |
| [docs/PLAN.md](docs/PLAN.md) | Positioning, scope and cut list, 48h timeline by role, milestones, risks, post-hack plan |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System diagram, module boundaries, API contracts, scoring formulas, LLM policy, external APIs, env vars, reliability checklist |
| [docs/DATA.md](docs/DATA.md) | India seed data (tariffs, fares, speeds, CO2) with sources and dates; seed file schemas |
| [docs/DEMO_AND_PITCH.md](docs/DEMO_AND_PITCH.md) | Priya story, 3-minute video script, deck outline, live-demo safeguards, submission checklist |
| [docs/DEPLOY_SETUP.md](docs/DEPLOY_SETUP.md) | What's configured on Vercel and how to switch on Google sign-in |
| [docs/TASKS.md](docs/TASKS.md) | Task board (T01–T83) with owners, dependencies and acceptance criteria |
| [docs/VERIFY.md](docs/VERIFY.md) | Everything to verify by hand, with where to check |
| [docs/PROBLEM_STATEMENT.md](docs/PROBLEM_STATEMENT.md) | Original problem statement |
| [reports/SmartJourney AI hackathon plan.md](reports/SmartJourney%20AI%20hackathon%20plan.md) | Synthesized research report (primary source for these docs) |
| [research_notes/](research_notes/README.md) | Raw research notes (taken from search snippets; verify before quoting) |

## Status

- [x] Research and planning complete (11 Dec 2026)
- [x] Scaffold, contracts, AI client with fallbacks (T01, T03, T04, T16)
- [x] Seed data, geo fallbacks, fares, scorer, grounded reason, `/api/transport` (M1)
- [x] Parser, planner, rebudget, matcher, all UI pages (M2, M3)
- [x] Audit fixes #10–#15 and T66 — **200 unit tests** in 23 files (`pnpm test`, 13 Dec)
- [x] Semi-final upgrade (16 Dec): Explore India, Move in 11 cities, coverage guard, motion system (T72–T76)
- [ ] Vercel production deploy + LLM key (T02)
- [ ] M5 demo-ready · M6 video + deck · M7 submitted


**AI contributor** · OpenAI Codex assisted with the Wave 1 audit fixes and verification.

Data and services: Routing © OpenStreetMap contributors (OSRM) · Weather by [Open-Meteo](https://open-meteo.com/) (CC BY 4.0) · Map tiles © OpenStreetMap contributors (`tile.openstreetmap.org`) · Fare and emission sources are listed in [docs/DATA.md](docs/DATA.md).

License: _TBD_ (the team hasn't picked one yet).

## Roadmap

Verified sign-in, ONDC-ready ticketing (not integrated today), ride pricing for more Explore cities (Shimla, Kochi, Udaipur… are browse-only today), Match profiles beyond Bengaluru, translated Explore copy, a one-college pilot, voice input.
