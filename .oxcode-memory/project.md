# SmartJourney AI — project memory

- What: AI travel planner for India. Plan (itinerary from a prompt) → Move (compare metro/bus/auto/cab with fares, time, CO2) → Match (find travel buddies, demo data). Plus Explore India atlas, Seasons, Packing, Passport, Settings, accounts. Planning and Move cover 31 cities; Match is Bengaluru-only demo data.
- Stack: Next.js 16 App Router + TypeScript + Tailwind 4, Vercel AI SDK + Zod, react-leaflet/OSM, Vitest, pnpm. Deployed on Vercel (production: rack-it-up-zeta.vercel.app).
- AI: provider chain in `src/lib/ai/providers.ts` (Gemini / Groq / OpenAI / OpenRouter), rule-based fallback when no key; `DEMO_MODE=true` forces fixtures.
- i18n: six UI languages (en, hi, mr, kn, ta, te) under `src/i18n/`.
- Team: Team SuperNova (Rack It Up 2026 hackathon). Repo on GitHub: Kshitij-Prakash10/Rack-it-Up.
- Checks: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.
- House rules: `.oxcode/skills/smartjourney-rules/SKILL.md` and `AGENTS.md`. The UI design is final, including the live transit-map background: don't change styling unless asked.
