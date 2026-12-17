---
name: smartjourney-rules
description: House rules for working on SmartJourney AI (Next.js travel planner for India). Use for any change in this repository.
---

# SmartJourney AI — rules for OxCode

You are working on **SmartJourney AI (Plan → Move → Match)**, a Next.js 16 App Router app deployed on Vercel. The full operating manual is [AGENTS.md](../../../AGENTS.md); read it and [docs/TASKS.md](../../../docs/TASKS.md) before your first change. The points below are the ones that break things most often.

## Never change without being asked

- **Styling, layout and visual design.** The UI is finished. Don't touch Tailwind classes, CSS, fonts, colours, spacing or component structure unless the task is explicitly about them.
- **The six UI languages** (English, Hindi, Marathi, Kannada, Tamil, Telugu). Every user-visible string lives in `src/i18n/messages/**` and `src/i18n/atlas/**`; add new strings to all six.
- **Light/dark mode** and the **"Made by Team SuperNova"** footer credit.
- **`src/lib/schemas/`** — a frozen contract. Propose changes in the PR description instead.

## Code rules

- The LLM never does arithmetic: fares, minutes, totals, CO2 and splits are computed in TypeScript.
- All model calls go through `src/lib/ai/client.ts`; all external HTTP through `src/lib/geo/*` or `src/lib/ai/*`. Every external call has a timeout and a fallback, and every LLM output is `safeParse`d.
- Keys stay server-side: no `NEXT_PUBLIC_` secrets, never commit `.env*` (only `.env.example`).
- Read `node_modules/next/dist/docs/` before using a Next.js API — this version differs from older training data.
- Money in integer rupees, distance in km, time in minutes, CO2 in grams. Estimated values render "~₹ est.".
- Small, scoped changes. Don't refactor, rename or reformat unrelated code. No new dependencies without a one-line reason.

## Before you say you're done

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

Also run the fallback path (no LLM key, or `DEMO_MODE=true`) for anything that calls out, and update the task's status in `docs/TASKS.md`.

## Git

Branch from `main`, open a PR, never push to `main` directly. Commit style: `<type>(<scope>): <summary> [Txx]`.
