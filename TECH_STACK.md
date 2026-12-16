# SmartJourney AI — Tech Stack

SmartJourney AI is a full-stack web application built with a single **Next.js** codebase. Its core design principle is simple: deterministic TypeScript code calculates every fare, duration, and CO2 estimate, while AI is used only for understanding natural-language requests and writing clear explanations.

## Framework & Language
- **Next.js `16.5.1`** (App Router, Turbopack, Route Handlers on the Node.js runtime)
- **React `19.3.1`** & **React DOM `19.3.1`**
- **TypeScript `^5`** with strict static typing
- **Node.js `22.x`** runtime & **pnpm `10.28.0`** package manager

## Styling, Fonts & Accessibility
- **Tailwind CSS `4.3.3`** (`@tailwindcss/turbopack`) using CSS custom properties for persistent **light and dark themes**
- **Google Fonts via `next/font`**: `Bricolage Grotesque` (display), `Instrument Sans` (body), plus Indic script fonts — `Mukta` (Devanagari: Hindi & Marathi), `Baloo Tamma 2` (Kannada), `Mukta Malar` (Tamil), and `Baloo Tammudu 2` (Telugu)
- **Custom i18n layer** supporting English, Hindi, Kannada, Tamil, Telugu, and Marathi, plus **live English-keyboard transliteration** in the prompt box (via a server-side `/api/transliterate` proxy to Google Input Tools with an offline travel-word fallback)

## Motion & Interaction (no extra libraries)
- **CSS keyframes** for page transitions (`app/template.tsx`), staggered entrances, confetti and click sparks
- **Scroll-driven animations** (`animation-timeline: view()` / `scroll(root)`, wrapped in `@supports`) for section reveals and the header progress bar
- **Pointer Events** with pointer capture for the swipe deck, the momentum spin wheel and drag-to-reorder lists (mouse, pen and touch)
- **`useSyncExternalStore` + `localStorage`** for the bucket list, home city and quiz best score, with no hydration mismatch
- Everything is disabled under **`prefers-reduced-motion`**

## AI & Validation
- **Vercel AI SDK (`ai ^7.1.5`)** for structured LLM output
- **Multi-provider support** with fallback chain:
  - `@ai-sdk/google` (Gemini)
  - `@ai-sdk/groq` (Groq)
  - `@ai-sdk/openai` (OpenAI / compatible endpoints)
  - Rule-based fallback mode when no API key is configured
- **Zod `^4.6.7`** for strict request, response, itinerary, transport, and seed-data validation

## Data & Accounts
- **JSON seed & cache files** (`data/seed/`, `data/cache/`, `data/fixtures/`) for official tariffs, landmarks, routes, and fictional companion profiles
- **India atlas** (`data/india/atlas.json`): 36 states/UTs and 190+ cities, validated by Zod at load and served by `GET /api/explore`
- **Optional database-backed accounts** via **`@libsql/client ^0.18.0`** (libSQL / SQLite / Turso) with `scrypt` password hashing and revocable, expiring sessions (`server-only`)

## Maps, Routing & Weather
- **Leaflet `^1.9.4`** & **`react-leaflet ^5.0.0`** for interactive maps (with inverted dark-mode tile styling)
- **OpenStreetMap** ecosystem: OSRM for road routing (with cached fallback), openrouteservice / Haversine fallback, and Photon / Nominatim for geocoding
- **Open-Meteo** for weather and rain signals

## Testing & Code Quality
- **Vitest `^5.1.2`** for unit and API tests (scorer, fares, planner, rebudget, matcher, guards, accounts)
- **ESLint `^10`** with `eslint-config-next`
- **TypeScript typecheck** (`next typegen && tsc --noEmit`)

## Deployment & Hosting
- **Vercel** (zero-config Next.js deployment with production and preview environments)
- Health check endpoint at `/api/health` and `DEMO_MODE` fixture support
