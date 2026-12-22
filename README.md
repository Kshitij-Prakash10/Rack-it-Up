<div align="center">

<a href="https://rack-it-up-zeta.vercel.app">
  <img src="docs/assets/readme/hero.svg" alt="SmartJourney AI: Plan, Move, Match. The budget-first travel referee for everyday India." width="100%">
</a>

<p>
  <a href="https://rack-it-up-zeta.vercel.app"><img alt="Live demo" src="https://img.shields.io/badge/live%20demo-rack--it--up--zeta.vercel.app-ffc93c?style=for-the-badge&labelColor=1e1537"></a>
</p>
<p>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-1e1537?style=flat-square&logo=nextdotjs">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-6b2fa0?style=flat-square&logo=typescript&logoColor=white">
  <img alt="852 Vitest tests" src="https://img.shields.io/badge/tests-852%20passing-176b3b?style=flat-square&logo=vitest&logoColor=white">
  <img alt="Works with no AI key" src="https://img.shields.io/badge/works%20with-no%20AI%20key-c2410c?style=flat-square">
  <img alt="35 cities with priced rides" src="https://img.shields.io/badge/priced%20rides-35%20cities-1e8a4c?style=flat-square">
  <img alt="6 languages" src="https://img.shields.io/badge/languages-6-e0569b?style=flat-square">
  <img alt="36 states and UTs" src="https://img.shields.io/badge/India-36%20states%20%26%20UTs-b98500?style=flat-square">
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-5a5170?style=flat-square"></a>
</p>

**[Live demo](https://rack-it-up-zeta.vercel.app)** · [See it work](#-see-it-in-action) · [Features](#-plan--move--match) · [How it works](#%EF%B8%8F-how-it-works) · [Run it locally](#-run-it-locally) · [Docs](#-docs)

</div>

> **Metro, bus, auto or cab: which is cheapest, fast enough and sensible at 10 pm, and why?**
> SmartJourney ranks every way to make a trip by rupees, minutes, estimated traffic and CO₂, explains its pick in plain words, and finds someone on the same leg to split the fare with. Ask in English or Hinglish, and read the whole site in English, Hindi, Kannada, Tamil, Telugu or Marathi. **Plan and Move work in 35 Indian cities.**

> *"They sell you the flight and hotel. Maps shows you routes. We referee the ₹40-vs-₹180 decisions you make six times a day once you land, we tell you why, and we find someone on your leg to split it with."*

<sub>Built by **Team SuperNova** for **Rack It Up 2026** (48-hour online hackathon by Rack'Em / Karma Enterprises) · Theme: **AI for Everyday India**. Every feature works without signing in; a free account keeps your saved trips, bucket list and packing list on every device. Companion profiles are fictional demo data.</sub>

## 🎬 See it in action

<p align="center">
  <img src="docs/assets/readme/journey.gif" alt="Typing a trip in one sentence on Home, getting a priced 2-day Bengaluru plan under ₹3,000 with a trip map, then opening Move to see the ranked rides with the reason for the pick" width="100%">
</p>
<p align="center"><sub>One sentence → a 2-day plan under ₹3,000 with a trip map → every ride compared, with the reason for the pick. Recorded with no AI key (rule-based mode), on the live transit-map background.</sub></p>

## 🧭 Plan · Move · Match

Meet **Priya**: 20, a student from Indore, landing at Bengaluru airport at 10 pm with ₹3,000 for two days. Every operator app shows its own inventory, and Maps doesn't weigh her budget, the hour, safety and CO₂ together. SmartJourney does. <sub>([full problem statement](docs/PROBLEM_STATEMENT.md))</sub>

<table>
<tr>
<td width="50%" valign="top">

### 📝 Plan
Describe the trip in one line. You get a day-by-day plan with **every ride and activity priced by code**, a running total against your budget, a **trip map** with numbered stops, and a **budget slider** that swaps rides and shows exactly what changed. **Trip Rescue** rebuilds the plan when you arrive late or have to leave early. Save the trip, or **share it on WhatsApp** with a link that rebuilds it.

</td>
<td width="50%">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/plan-dark.png">
  <img src="docs/assets/readme/plan-light.png" alt="Plan page: what we understood from the request, a trip map with numbered stops, and a ₹2,925 of ₹3,000 trip total" width="100%">
</picture>

</td>
</tr>
<tr>
<td width="50%">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/move-dark.png">
  <img src="docs/assets/readme/move-light.png" alt="Move page: Airport bus + auto picked at ₹338 with a reason, fare and door-to-door bars against a cab, an 'Is this fare fair?' check and a late-ride card" width="100%">
</picture>

</td>
<td width="50%" valign="top">

### 🛺 Move <sup>hero</sup>
A tested TypeScript scorer ranks walk, metro, bus, auto, cab and combos on **fare, minutes, est. traffic, walking and CO₂**. After 21:00 long walks drop out and late buses rank lower. The reason is written only from the scorer's numbers. Check a driver's quote, see the **cheapest fare for every vehicle**, find a **better time to leave**, and send a late ride to someone you trust. **Works in 35 cities.**

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🤝 Match
*Split the ride, not your safety.* Finds people on the **same leg within ±20 min**, runs hard filters first (18+, opt-in same-gender), then shows how the fare splits per head, straight from the matcher. First names only, public pickup points, report and block. <sub>Bengaluru only. Demo data, fictional profiles.</sub>

</td>
<td width="50%">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/match-dark.png">
  <img src="docs/assets/readme/match-light.png" alt="Match page: how the fare splits for 4 riders in a cab, and three fictional students leaving within 10 minutes with match scores and a public pickup point" width="100%">
</picture>

</td>
</tr>
</table>

### 🗺️ And all of India to explore

<table>
<tr>
<td width="55%">
  <img src="docs/assets/readme/swipe.gif" alt="Explore India swipe deck: dragging city cards right to save and left to skip; Guwahati shows rides priced and a Plan Guwahati button" width="100%">
</td>
<td width="45%" valign="top">

**Explore India** covers all **28 states and 8 union territories** and **333 cities and places**: capital, languages, best season, food, festivals and travel tips.

- 🗺️ **Atlas:** tile map with instant search (“biryani” → Telangana)
- 💘 **Swipe:** drag right to save, left to skip
- 🎡 **Spin:** fling the wheel for your next trip
- 🧠 **Quiz:** guess the state from dish, festival, landmark
- 🧳 **Bucket list:** drag to rank

The 35 cities we price open straight into Plan and Move.

</td>
</tr>
</table>

<details>
<summary><b>📸 More screens</b> (landing page, home, Explore India)</summary>

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/landing-dark.png">
  <img src="docs/assets/readme/landing-light.png" alt="Landing page with the SmartJourney AI wordmark, sign up, log in, continue with Google or as a guest, on the live transit-map background" width="100%">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/home-dark.png">
  <img src="docs/assets/readme/home-light.png" alt="Home: Kahaan jaana hai? prompt box with voice input and a sample ride decision" width="100%">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/explore-dark.png">
  <img src="docs/assets/readme/explore-light.png" alt="Explore India: 28 states, 8 union territories, 197 cities and places and 31 with priced rides, with search and game tabs" width="100%">
</picture>

<sub>Screenshots follow your GitHub theme: switch to dark mode to see the dark UI.</sub>

</details>

<details>
<summary><b>✨ Everything else in the app</b></summary>

<br>

| | |
|---|---|
| 🌆 **Live transit-map background** | A city of streets and metro lines behind every page. It lights up around the mouse or finger, a tap sends out a ripple, and coaches run along the lines. Day and night palettes; a still picture when animations are reduced. |
| 🛟 **Trip Rescue on Plan** | Arriving late, or finishing early on the last day? Pick the stops you want to keep, preview what moves or drops out, then apply it. Every ride is priced again, and you can restore the original plan. |
| 💸 **Fare tools on Move** | **Cheapest fare for every vehicle** (one way, return or a month of commuting) and **"Is this fare fair?"** for a driver's quote, with the fare working behind the answer. |
| 🧮 **"Where can ₹50 take me?"** | Lists the places a fare budget covers. Filter by travel time and walking, price the return trip too, sort by quickest or cheapest, and compare up to three places. |
| ⏰ **Leave at a better time?** | Scores our pick at times around yours and only suggests one that is no slower and no dearer, never after dark when night rules are on. |
| 🆘 **Late-ride card** | After dark, send your ride to someone you trust or call 112 in one tap. |
| 🔗 **Share on WhatsApp** | A plan link that rebuilds the trip, including a moved budget slider. |
| 🎙️ **Voice input** | Speak in English, Hinglish or an Indian language on Plan, Home, Explore search and the packing list. Noise suppression, a speech-band filter and a voice-activity detector. Uses the browser's own speech recognition, so it needs a supported browser but no keys. |
| ⌨️ **Type in your script** | Pick Hindi, Kannada, Tamil, Telugu, Bengali or Marathi in the prompt box and type in English letters: "raat" becomes "रात". |
| 🌐 **Six languages** | English, हिन्दी, ಕನ್ನಡ, தமிழ், తెలుగు and मराठी: the whole site and the Explore atlas are translated. Language picker and light/dark toggle in the top bar. |
| 🚧 **Honest coverage guard** | “3 days in Gangtok” gets a friendly “not covered yet” card with the nearest covered cities, not a silent Bengaluru plan. |
| 📊 **Dashboard, Seasons, Passport, Packing** | Saved trips and stats, where to go each month, stamp states and earn badges, an adaptive packing checklist. |
| 🔐 **Optional accounts** | Username sign-up or Google sign-in (OAuth 2.0 + PKCE, no SDK), with per-user sync of saved trips, bucket list, passport, packing list, quiz best and home city. Signing out clears them from that browser. Guests can use everything. |
| 🌱 **CO₂ badge** | Every plan shows how much CO₂ it saves against going everywhere by cab. |
| 🎞️ **Motion with no libraries** | CSS keyframes, scroll-driven animations, a canvas background and pointer-event drags, all switched off under reduced motion. |

</details>

<details>
<summary><b>🧾 Feature details and status</b></summary>

<br>

| Module | What it does | Status |
|---|---|---|
| **Move: Transport Companion** (hero) | A deterministic TypeScript scorer ranks walk, metro, bus, auto and cab, plus combinations such as bus + last-mile auto. It uses official tariffs where available, OSRM durations scaled by time-of-day traffic, and CO2 per mode. After 21:00, long walks are excluded and late buses rank lower; rain adds a penalty. The LLM only parses the request and writes a one- or two-sentence reason from the scorer's numbers. | **Solid** |
| **Plan: Trip Planner** | The LLM writes a thin, structured JSON itinerary. Code recomputes every cost and total and checks business rules. A **budget slider** re-optimises the legs and shows a diff, e.g. "Upgraded Airport bus + auto → Cab (app) on day 1: 33 min faster for ₹1,135 more". | **Solid** |
| **Match: Companion Matcher** | "Split the ride, not your safety." It finds people on the **same leg** within ±20 min, using seeded fictional profiles. Hard filters (18+, opt-in same-gender) run before similarity scoring. It shows the per-head fare and has safety-by-design UI: first name only, masked connect, public pickup points, share-trip and report/block. | **Thin** |
| **Move and Plan in 35 cities** | City chips, city-aware landmarks and defaults, and race-bar charts of fare and door-to-door minutes. Compare links from a plan open the same city. Match stays a Bengaluru pilot. | **Solid** |
| **Semi-final additions** | Trip Rescue on Plan, fare tools and budget filters on Move, the live transit-map background with day and night themes, a trip map on Plan, "Leave at a better time?", voice input, Share on WhatsApp and the late-ride card. | Added 16–17 Dec |
| **Explore India** (`/explore`) | Every state and UT with capital, languages, best season, food, festivals, a fun fact, travel tips (permits/advisories) and its cities. Tile-map cartogram with keyboard navigation, instant search, **swipe deck**, **spin wheel**, **quiz** and a drag-to-rank **bucket list**. Cities we price link straight into Plan and Move, and 22 nearby places such as Mahabalipuram, Sarnath and Konark open with their exact stop and ride. | Added 16–17 Dec |
| **Accounts** | Username and password sign-up, with "Continue with Google" where it is configured. **Save a trip** from Plan and open it from the dashboard; saved trips, bucket list, passport, packing list, quiz best and home city sync to the account. What you saved as a guest is added when you first sign in, and signing out clears the account's data from that browser. Passwords are hashed with scrypt. | **Solid** |
| Offline mode, emergency assistant, automatic live replanning, KYC | Not built yet (Trip Rescue replans when you ask it to) | **Roadmap** |

Design rule: **code owns every rupee, minute and gram of CO2. The LLM only translates intent in and explanations out.**

</details>

## ⚙️ How it works

<p align="center">
  <img src="docs/assets/readme/pipeline.svg" alt="Your sentence flows through Parse, Plan, Move, Re-budget and Match. The LLM handles words in and out; TypeScript computes every rupee, minute and gram of CO2." width="100%">
</p>

> **Design rule:** code owns every rupee, minute and gram of CO₂. The LLM only translates intent in and explanations out. With no AI key at all, a rule-based parser and template explanations take over.

<details>
<summary><b>The five steps in detail</b></summary>

<br>

0. **Explore:** browse India state by state, play the swipe/spin/quiz games, and save places. Cities with priced rides open straight into Plan.
1. **Parse:** your sentence (English or Hinglish) becomes structured constraints (origin, destination, days, budget, start time, night rules). An LLM does this when a key is set; otherwise a rule-based parser.
2. **Plan:** an LLM (or a template) picks places from our seeded list; code prices every leg and activity, adds the totals and fits the plan to your budget.
3. **Move:** a tested TypeScript scorer ranks every way to make a leg on fare, minutes, estimated traffic, walking and CO2, with night rules after 21:00. The reason text is written only from the scorer's numbers.
4. **Re-budget and rescue:** the slider swaps rides greedily (best ₹ per minute) and shows exactly what changed. Trip Rescue reschedules the stops around a delay or an early finish. No LLM in either.
5. **Match:** fictional profiles on the same leg within ±20 min pass hard filters (18+, opt-in same-gender), get scored, and the fare is split per head (auto 3 seats, cab 4).

</details>

<details>
<summary><b>🧰 Tech stack</b></summary>

<br>

- **Next.js** (App Router, TypeScript, Tailwind), a single app on **Vercel**. Route handlers run on the Node runtime.
- **Vercel AI SDK + Zod** for structured LLM output. Provider chain: Gemini / Groq / OpenAI / OpenRouter / Claude → fallback provider → rule-based fallback (parse fixtures in `DEMO_MODE`).
- **JSON seed data** in the repo for 35 cities: fares, speeds, CO2, landmarks and places, plus fictional profiles for Bengaluru. The only database is the optional one for accounts.
- **OSRM** (public FOSSGIS server) for routing on Move, with a committed cache and haversine × detour as fallbacks. Plan and re-budget always route offline (cache or haversine). **Open-Meteo** for rain.
- **react-leaflet** with OpenStreetMap tiles (`tile.openstreetmap.org`), loaded client-only.
- **Motion without libraries:** CSS keyframes, scroll-driven animations (`animation-timeline`, inside `@supports`), a canvas transit-map background, pointer events for every drag (swipe, wheel fling, bucket reorder), `useSyncExternalStore` over `localStorage`. All motion is disabled under `prefers-reduced-motion`.
- **Vitest** for pure logic. **`DEMO_MODE`** and **`/api/health`** for reliability.
- **[OxCode](https://www.oxcode.ai/)** AI coding agent for development (project skill in `.oxcode/skills/`, memory in `.oxcode-memory/`). See [docs/OXCODE.md](docs/OXCODE.md).

</details>

<details>
<summary><b>📁 Repo structure</b></summary>

<br>

```
src/app/                    pages + api/ route handlers
src/components/background/  live transit-map background (canvas) + its network (+ tests)
src/components/explore/     tile map, state panel, swipe deck, spin wheel, quiz, bucket list
src/components/motion/      click sparks, tilt cards, count-up, confetti, theme switch
src/features/planner/       itinerary prompt, validation, recompute, re-budget, trip rescue
src/features/transport/     fares, time, CO2, scorer (+ tests), grounded reason, vehicles, reach
src/features/matcher/       filters, score, split, explanation (+ tests)
src/features/explore/       India atlas, search, exact stops, seasons, packing rules, passport (+ tests)
src/lib/accounts/           optional accounts: sessions, Google sign-in, saved data
src/lib/schemas/            Zod contracts (frozen)
src/lib/ai/client.ts        the only way to call an LLM
src/lib/geo/                OSRM, committed cache, haversine, weather, warm-cache CLI (warmCache.ts)
data/seed/<city>/           tariffs, landmarks, places (35 cities); profiles for Bengaluru only
data/india/atlas.json       states and union territories for Explore India
data/cache/osrm/            committed road routes for all landmark pairs (OSRM)
data/fixtures/              parse fixtures for DEMO_MODE
docs/                       plan, architecture, data, demo, interfaces, problem statement, OxCode
```

</details>

<details>
<summary><b>📊 Data sources: what's live, estimated and mocked</b></summary>

<br>

Every price comes from the seed JSON in `data/seed/<city>/` (sources in [docs/DATA.md](docs/DATA.md)), and the app labels estimates **"~₹ est."**. The app calls these outside services, each with a fallback when it doesn't answer:

- **OSRM** (routing on Move), **Open-Meteo** (rain) and **OpenStreetMap** tiles (map). All free and keyless.
- **An LLM**, if a key is set. It receives the trip request.
- **Google Input Tools**, only when you type in an Indian language in the prompt box. Common words convert from a built-in list; other words are sent one at a time through our server.
- **Your browser's speech recognition**, only when you use voice input. Some browsers process the audio on their own servers.

| Data | Status |
|---|---|
| Routes and durations | **Real road distances and drive times** from OpenStreetMap (OSRM) for all 1,892 pairs of the 44 Bengaluru landmarks, committed in `data/cache/osrm/bengaluru.json` (each other city has its own cache file), so Plan, re-budget and Move use them with no network call. Refresh with `pnpm dlx tsx src/lib/geo/warmCache.ts --all` (one OSRM table request). Off-landmark points use live OSRM, else straight-line × detour. Traffic is an **estimate** (calibrated time-of-day multiplier), labelled "est. traffic". |
| Auto tariffs (Bengaluru) | Official notified tariff (as reported); still "~₹ est." on straight-line distances. Not offered for airport legs. |
| Metro fares | Reported slabs. Some zones are estimated and labelled "approx." |
| Bus and cab fares | **Estimated** ranges, labelled "~₹ est.". Airport cabs include an estimated ₹200 toll and pickup fee. |
| CO2 factors | Bus, auto and taxi are sourced. Metro is **estimated**. |
| Companion profiles | **Fictional demo data** (Bengaluru only) |
| Explore India atlas | General travel information (capitals, languages, seasons, food, festivals); city coordinates are **approximate** and used only for straight-line distances. Not used for any fare. |

Sources: [docs/DATA.md](docs/DATA.md).

</details>

## 🚀 Run it locally

```bash
# prerequisites: Node.js 20+ (22 recommended), pnpm 10
pnpm install
cp .env.example .env.local   # optional: add ONE LLM key; the app works without any
pnpm dev                     # http://localhost:3000
pnpm typecheck && pnpm lint && pnpm test
```

Pages: `/` (landing page: sign up, log in, Google or continue as a guest), `/home` (prompt), `/dashboard` (saved trips and stats), `/plan` (itinerary + trip map + budget slider + CO2), `/move` (ride comparison + fare tools), `/match` (split the ride), `/explore` (India atlas + games; `?state=kerala`, `?tab=swipe|spin|quiz|bucket`), `/seasons`, `/passport`, `/packing`, `/settings`, `/account`.
API: `GET /api/health`, `GET /api/landmarks`, `GET /api/explore` (`?q=`, `?region=`, `?state=`), `POST /api/parse`, `/api/plan`, `/api/plan/rebudget`, `/api/plan/rescue`, `/api/transport`, `/api/transport/times`, `/api/transport/vehicles`, `/api/transport/fare-check`, `/api/transport/reach`, `/api/match`, `GET`/`PUT /api/me` (signed-in data sync), `GET /api/transliterate`, `/api/auth/google` — contracts in `src/lib/schemas/` (the types for `times`, `vehicles`, `fare-check` and `reach` are in `src/features/transport/`, and for `rescue` in `src/features/planner/rescueContract.ts`).

<details>
<summary><b>Optional accounts</b></summary>

<br>

The front page (`/`) offers sign-up and log-in, or use `/signup` and `/login`. Plan, Move and Match are available to guests. Saved data is stored as small JSON items per account (`src/lib/accounts/data.ts` lists what is accepted) and synced through `/api/me`. Signing out removes it from that browser, so the next person there doesn't see it. For local testing, run `mkdir -p .data` and set `AUTH_DATABASE_URL=file:./.data/accounts.db` in `.env.local`. The app creates the tables on first use.

On Vercel, set `AUTH_DATABASE_URL` to a hosted libSQL/Turso database URL and `AUTH_DATABASE_TOKEN` to its server-side token. Use a separate database for previews. Accounts stay unavailable when the database settings are missing. Password reset and email recovery are outside this flow.

</details>

<details>
<summary><b>Deploy to Vercel</b></summary>

<br>

The app deploys as-is: no `vercel.json` and no build settings to change. It builds with `vercel build` and runs on Node 22. Every external call has a timeout and an offline fallback, so a deploy with **no environment variables at all** works: rule-based parsing, template explanations, straight-line routing when OSRM is down, and accounts switched off.

1. vercel.com → **Add New… → Project** → import `Rack-it-Up` from GitHub. Framework: Next.js (auto-detected). Leave the build, output and install commands at their defaults; pnpm is detected from the lockfile.
2. Under **Settings → Environment Variables**, add what you need for **Production** and **Preview**. Never prefix these with `NEXT_PUBLIC_`.

   | Variable | Needed? | What it does |
   |---|---|---|
   | `GOOGLE_GENERATIVE_AI_API_KEY` / `GROQ_API_KEY` / `OPENAI_API_KEY` / `OPENROUTER_API_KEY` / `ANTHROPIC_API_KEY` | Optional, one or two | Turns on live AI parsing and explanations. Without one, the UI says "AI offline — rule-based mode". |
   | `AI_PROVIDER`, `AI_MODEL`, `AI_FALLBACK_PROVIDER`, `AI_FALLBACK_MODEL` | Optional | Pin a provider/model and a fallback. Empty means the first key found, in the order of the row above. |
   | `AI_TIMEOUT_MS` | Optional | LLM timeout, default `18000`. |
   | `AUTH_DATABASE_URL` + `AUTH_DATABASE_TOKEN` (or `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN`) | Optional, for sign-in | A hosted libSQL/Turso database (`libsql://…` URL and its token). The `TURSO_*` names, which Turso's Vercel integration creates, also work; `AUTH_*` wins if both are set. A `file:` URL is ignored on Vercel because its disk is read-only, so accounts stay off. |
   | `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` | Optional, for "Continue with Google" | OAuth client (Web application) from Google Cloud Console. Add `https://<your-domain>/api/auth/google/callback` as an authorised redirect URI. Needs the accounts database too; without these the Google button shows "not set up yet". |
   | `AUTH_URL` | Optional | Fixed public URL used for the Google redirect (e.g. the production domain); defaults to the request's own origin. |
   | `DEMO_MODE` | Optional | `true` serves saved fixture answers with no LLM calls, a safe mode for a live demo. |
   | `RATE_LIMIT_PER_10MIN` | Optional | Per-IP API limit, default `60`. Sign-in attempts are capped at 10. |
   | `OSRM_BASE_URL`, `GEOCODER_USER_AGENT` | Optional | Routing overrides. The defaults use the public OSRM server. |

3. **Accounts (optional):** create a database with the [Turso CLI](https://docs.turso.tech/cli/introduction): run `turso db create smartjourney`, then `turso db show smartjourney --url` for `AUTH_DATABASE_URL` and `turso db tokens create smartjourney` for `AUTH_DATABASE_TOKEN`. The tables are created on first use. Give Preview a separate database.
4. Deploy. Every push to `main` redeploys production; every PR gets a preview URL.
5. **After each deploy**, check:
   - `/api/health` returns `ok: true`, the provider you expect (or `null` for rule-based mode), `accounts: true` if you configured Turso, and the deployed `commit`.
   - The hero journey: on `/home`, pick "Airport to Indiranagar at 10 pm…" → **Plan** shows ₹3,000 or less → **Compare** opens Move with "Our pick" → **Match** finds ride partners.
   - `/signup` creates an account and `/account` shows it (only if accounts are on).
   - The dark-mode toggle and language picker persist after a reload.

</details>

## 📚 Docs

<details>
<summary><b>Docs index</b> (start with <a href="AGENTS.md">AGENTS.md</a>)</summary>

<br>

| Doc | What's in it |
|---|---|
| [AGENTS.md](AGENTS.md) | Rules for humans and AI coding agents working in parallel (read first) |
| [docs/OXCODE.md](docs/OXCODE.md) | Building with OxCode: install, project skill and memory, example tasks |
| [docs/PLAN.md](docs/PLAN.md) | Positioning, scope and cut list, and the original 48-hour timeline (kept as a record) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System diagram, module boundaries, API contracts, scoring formulas, LLM policy, external APIs, env vars, reliability checklist |
| [docs/INTERFACES.md](docs/INTERFACES.md) | Interfaces between modules |
| [docs/DATA.md](docs/DATA.md) | India seed data (tariffs, fares, speeds, CO2) with sources and dates; seed file schemas |
| [docs/DEMO_AND_PITCH.md](docs/DEMO_AND_PITCH.md) | Priya story, 3-minute video script, deck outline, live-demo safeguards, submission checklist |
| [docs/PROBLEM_STATEMENT.md](docs/PROBLEM_STATEMENT.md) | Original problem statement |
| [reports/](reports/) | Semi-final checks, fare evidence, health and road audits |

</details>

<details>
<summary><b>✅ Status and roadmap</b></summary>

<br>

- [x] Research and planning complete (11 Dec 2026)
- [x] Scaffold, contracts, AI client with fallbacks (T01, T03, T04, T16)
- [x] Seed data, geo fallbacks, fares, scorer, grounded reason, `/api/transport` (M1)
- [x] Parser, planner, rebudget, matcher, all UI pages (M2, M3)
- [x] Audit fixes #10–#15 and T66
- [x] Vercel production deploy with an LLM key: <https://rack-it-up-zeta.vercel.app>
- [x] Planning and Move in 35 cities; ride matching pilot in Bengaluru
- [x] Semi-final fixes (16 Dec)
- [x] Departure times, voice input, shareable plans and late-ride card (16 Dec)
- [x] Trip map, Explore India, live background, new themes, fare tools (17 Dec)
- [x] New design with sidebar, landing page, dashboard, passport and Explore games; synced saved trips; development set up for OxCode (17 Dec)
- [x] Trip Rescue, budget filters with return trips, exact stops in Explore, safer account sync (17 Dec) — **913 unit tests** in 57 files (`pnpm test`)

**Roadmap:** Verified sign-in (college email OTP, DigiLocker), ride matching beyond Bengaluru, ONDC-ready ticketing (not integrated today), a one-college pilot, spoken answers.

</details>

---

<div align="center">

**AI contributor** · OpenAI Codex assisted with the Wave 1 audit fixes and verification.

Data and services: Routing © OpenStreetMap contributors (OSRM) · Weather by [Open-Meteo](https://open-meteo.com/) (CC BY 4.0) · Map tiles © OpenStreetMap contributors (`tile.openstreetmap.org`) · Fare and emission sources are listed in [docs/DATA.md](docs/DATA.md).

The code is released under the [MIT License](LICENSE). Third-party data and services keep their own terms: OpenStreetMap data, including the routes cached in `data/cache/osrm/`, is © OpenStreetMap contributors under the [ODbL](https://www.openstreetmap.org/copyright), and Open-Meteo weather is CC BY 4.0.

<sub>Made with 💜 by <b>Team SuperNova</b></sub>

</div>
