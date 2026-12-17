# AGENTS.md — Operating manual for AI coding agents and humans

This repo is **SmartJourney AI (Plan → Move → Match)** for the Rack It Up 2026 hackathon. The 48-hour build ended on Sun 13 Dec 2026; the app now has to stay live and stable through the semi-final (17 Dec) and Demo Day (20 Dec). Several humans and coding agents work in parallel. These rules keep `main` deployable and stop people colliding. They apply to every tool (any coding agent or editor assistant) and every human.

## Read order (before your first change)

1. [README.md](README.md) — what the app does today, how to run it, status and roadmap.
2. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — module boundaries, API contracts, scoring, LLM policy.
3. [docs/INTERFACES.md](docs/INTERFACES.md) — functions shared between features.
4. [docs/DATA.md](docs/DATA.md) — if you touch fares, speeds, CO2 or seed JSON.
5. [docs/DEMO_AND_PITCH.md](docs/DEMO_AND_PITCH.md) — the hero journey every feature must serve.
6. [docs/PLAN.md](docs/PLAN.md) — the original hackathon plan, kept as a record.

## Golden rules

1. **All code is written inside the window** (after Fri 11 Dec 2026, 18:00 IST). Never paste code from any earlier SmartJourney prototype or pre-built project. Open-source libraries, frameworks, APIs and AI tools are allowed.
2. **Never commit secrets.** No keys in code, fixtures, logs, screenshots or `.env*` files. Only `.env.example` with names.
3. **Keys stay server-side.** No `NEXT_PUBLIC_` prefix on any secret. LLM and keyed API calls run only in route handlers / server code.
4. **The LLM never does arithmetic.** Fares, minutes, totals, CO2, splits and budgets are computed in TypeScript. The LLM parses intent, picks IDs from lists we give it, and writes prose from facts we give it.
5. **`src/lib/schemas` is a frozen contract.** Change it only via a PR titled `schema: …`, announced in team chat *before* merging, reviewed by A (schema steward) and every affected owner. Regenerate fixtures in the same PR.
6. **One feature folder per owner.** Edit only the folders your role owns (table below). Need a change elsewhere? Ask the owner or open a small PR they review.
7. **All model calls go through `src/lib/ai/client.ts`.** All external HTTP goes through `src/lib/geo/*` or `src/lib/ai/*`.
8. **Every external call has a timeout and a fallback** (LLM: 15–20 s → retry once → fallback provider → fixture/template; routing: cache → OSRM → haversine). Every LLM output is `safeParse`d.
9. **Keep `main` deployable.** Never push directly to `main`; merge only green PRs. Broken prod is a stop-everything event.
10. **Small PRs** (ideally < 300 changed lines, one task). Merge often.
11. **Keep the docs true.** A PR that changes what the app does, an API or the numbers in the demo script updates the README and the matching file in `docs/`.
12. **Label honesty:** estimated values render "~₹ est."; traffic is "est. traffic"; seeded profiles say "Demo data — fictional". Never claim "live traffic", "safe", "verified", "ONDC-integrated" or "first ever".
13. **Attribution:** keep the footer credits (© OpenStreetMap contributors for routing/tiles, Open-Meteo CC BY 4.0, map tile provider). Nominatim requests carry a custom User-Agent and stay ≤ 1 req/s; OSRM ≤ 1 req/s.
14. **No AI credit lines.** Don't add AI co-author trailers or "generated with" footers to commits, PRs or files.

## Ownership

| Role | Owns |
|---|---|
| **A — AI/backend** | `src/lib/ai/`, `src/lib/schemas/` (steward), `src/features/planner/`, `src/app/api/**` handlers, `data/fixtures/` |
| **B — Frontend** | `src/app/**/page.tsx`, layouts, `src/components/` |
| **C — Data/maps** | `data/seed/`, `data/cache/`, `src/lib/geo/`, `src/lib/seed/`, `src/features/transport/` |
| **D — Pitch/demo** | `src/features/matcher/`, `data/seed/*/profiles.json`, README pitch sections |
| Shared (announce before editing) | `package.json`, lockfile, config files, `AGENTS.md`, `CLAUDE.md`, `docs/*` |

Route handlers are thin, so `src/app/api/*` rarely conflicts: A owns the file, the feature owner owns the function it calls.

## Branches & commits

- Branch: `<type>/<slug>` — e.g. `feat/cheapest-rides`, `fix/account-sync`. Start from the latest `main`. Agents use separate git worktrees per branch.
- Commit: `<type>(<scope>): <summary>` — types `feat`, `fix`, `test`, `data`, `docs`, `chore`, `schema`. Example: `feat(transport): night walk penalty`.
- PR title: same form as the commit. Body: what, how tested, screenshots for UI, preview URL, fallback tested (yes/no).
- Squash-merge to `main`. Delete the branch.
- Before a submission or Demo Day, only announced blocker fixes merge.

## How to start a change

1. `git pull` `main`, and check the open PRs so two people don't build the same thing.
2. Tell the owner of the folder you'll touch (table above), and open a draft PR early.
3. Read the relevant contract in ARCHITECTURE.md. If it doesn't fit, **stop and raise it** — don't silently change schemas.
4. Build, test, open the PR, get it merged.

## Definition of done

- [ ] `pnpm typecheck` and `pnpm lint` pass; `pnpm test` passes (incl. new tests for pure logic).
- [ ] The PR says what the change should do, and it does.
- [ ] Manually checked on the **Vercel preview** (and on a phone-sized viewport for UI).
- [ ] **Fallback path tested** (e.g. no LLM key / dead routing URL / DEMO_MODE) for anything that calls out.
- [ ] No secrets, no `console.log` of user input or keys, no `NEXT_PUBLIC_` secrets.
- [ ] Estimates labelled; attribution intact.
- [ ] README and docs updated if behaviour, a contract or a demo number changed.

## Coding conventions

- TypeScript `strict`; no `any` in exported APIs; types inferred from Zod (`z.infer`).
- Validate at boundaries: request bodies, LLM outputs, seed files, external API responses.
- Pure logic (`fares`, `scorer`, `rebudget`, `filters`, `score`, `split`) has **no I/O** and lives next to its `*.test.ts`.
- Route handlers: `export const runtime = "nodejs"`; set `maxDuration`; parse → call feature → return; consistent error shape `{ error: { code, message }, fallbackUsed }`.
- Money in **integer rupees** (round at the end, `Math.round`; per-head splits `Math.ceil`); distance in km (float), time in minutes (integer for display), CO2 in grams.
- Times are local IST `"HH:MM"` strings in contracts; no timezone math in the client.
- LLM schemas: flat, all fields required, `.nullable()` not `.optional()`, enums, no unions/recursion.
- Map code only in `"use client"` components loaded with `next/dynamic(..., { ssr: false })`; never import `leaflet` from server code.
- Tailwind for styling; shared components in `src/components/ui`; mobile-first.
- No new dependencies without a one-line justification in the PR.

## Testing approach

- **Vitest unit tests** are mandatory for the scorer, fare functions, re-budget, matcher filters/score/split (see ARCHITECTURE §4.5 minimum set).
- One test validates **every seed and fixture JSON** against its schema.
- No tests that hit live LLMs or OSRM; mock `lib/ai` and `lib/geo`.
- Before each milestone: run the hero journey on the deployed preview/prod; run the fallback drill (no LLM key, dead OSRM, DEMO_MODE).

## What NOT to build

Voice output, offline mode/PWA, emergency assistant, automatic live replanning, expense tracker, booking/payments, KYC/DigiLocker, chat backend, live location sharing, GTFS routing, live train status, bike taxis in Bengaluru, a separate Python backend, a vector database. If you think one of these is needed, ask a human.

(Built since the original list: voice input, six interface languages, optional accounts, 31 cities, and Trip Rescue, which replans when the traveller asks.)

## Handoff

When you stop (end of shift, context limit, blocked):
1. Push your branch; keep the draft PR open.
2. In the PR description, write what's done, what's left, how to test it, and any gotchas.
3. Post the PR link in team chat.

## Escalation — ask a human when

- A schema/contract change is needed.
- Scope change, new dependency with wide impact, or anything on the "What NOT to build" list.
- A fact in DATA.md looks wrong, or an UNVERIFIED item becomes load-bearing.
- Prod is broken, a key may have leaked, or a rate limit is being hit.
- You'd need to edit another owner's folder.

Agents: when in doubt, stop and write the question in the PR description rather than guessing.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
