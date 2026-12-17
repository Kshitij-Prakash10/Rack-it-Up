# Semifinal checks [SF14]

A repeatable release check so fixes found by hand on production don't regress silently before the semifinal demo.

## What runs

| Piece | When | What |
|---|---|---|
| `.github/workflows/semifinal-checks.yml` → `checks` | PRs into, and pushes to, `semifinal` and `main` | Node 22, pnpm from `packageManager` (cached), `pnpm install --frozen-lockfile`, `typecheck`, `lint`, `test`, `build`. No AI keys, so tests and build use the rule-based fallback. |
| same workflow → `smoke` | Manual (`workflow_dispatch`, input `base_url`, optional `strict`) | `node scripts/semifinal-smoke.mjs <base_url>` against a deployment. |
| `scripts/semifinal-smoke.mjs` | Locally, any time | Plain Node 22, no dependencies. |

Pushing a file under `.github/workflows/` needs a token with the `workflow` scope.

## How to run the smoke script

```bash
pnpm build && pnpm start -p 3000 &            # or use any deployed URL
node scripts/semifinal-smoke.mjs http://localhost:3000            # human-readable
node scripts/semifinal-smoke.mjs http://localhost:3000 --json     # machine-readable
node scripts/semifinal-smoke.mjs <url> --strict                   # known-failing count as failures
node scripts/semifinal-smoke.mjs <url> --timeout 20000            # per-request timeout override (ms)
```

- Exit code: `0` when no check FAILs, `1` when any check FAILs (or the script crashes), `2` for bad arguments.
- Statuses: `PASS`, `FAIL`; for ids in `KNOWN_FAILING`: `KNOWN-FAIL` (still broken, doesn't fail the run) or `XPASS` (now passes: remove the id from the list so it guards from then on).
- It sends at most 2 requests per second, with a timeout on each (30 s; 65 s for `/api/plan`). A full run is 17 requests, well under the API limit of 60 per bucket per 10 minutes. Landmarks use one `?city=all` request grouped by city instead of 31 requests.
- Journeys go through the UI's path: `POST /api/parse {text, city: null}`, then `POST /api/plan {constraints}`. The city list is read from `src/lib/schemas/enums.ts`, so run it from a checkout.

## Latest run: 17 Dec 2026, `main` 22ee6e9

**13 passed, 0 failed**, both on a local production build with no AI key and on <https://rack-it-up-zeta.vercel.app>. All four review cases below are fixed and `KNOWN_FAILING` is now empty. The results further down are the first runs from 16 Dec, kept for comparison.

## Cases

Review cases and expected behaviour. They were in `KNOWN_FAILING` on base 4d5f9f9 and pass today:

| id | Prompt / call | Expected | Fix |
|---|---|---|---|
| `intercity.hyderabad-varanasi.plans-varanasi` | "Hyderabad to Varanasi, 2 days of sightseeing, budget 5000" | itinerary.city = varanasi | SF01 (already passes on the fallback; prod LLM picks Hyderabad) |
| `unsupported.surat-alone.rejected` | "Plan 2 days of sightseeing in Surat, budget ₹5,000 for one person, with culture and local food." | 400 `unsupported_location` from parse or plan | SF01 |
| `start-time.5pm.departs-after-17` | "Plan 2 days of sightseeing from Koramangala to Bannerghatta Biological Park, start at 5 pm, budget 5000" | parsed departAt 17:00 and no day-1 leg departs before 17:00 (legs before 05:00 count as after midnight) | SF02 |
| `sightseeing.bannerghatta-1day.more-than-one-transfer` | "Plan 1 day of sightseeing from Koramangala to Bannerghatta Biological Park, budget 2500" | more than one leg | SF01 + SF02 |

Guards (pass today):

| id | Check |
|---|---|
| `health.ok` | `/api/health` 200, `ok: true`, boolean `demoMode` |
| `city.pune.plans-pune`, `city.mysuru.plans-mysuru` ("Mysore" alias), `city.ooty.plans-ooty` | plan is in that city, has a visit and at least one leg |
| `transport.blr-airport.integer-fares` | `blr_airport → mg_road` at 22:00: ≥ 2 options, integer `costMinInr ≤ costMaxInr` and minutes, recommended option exists and isn't excluded |
| `labels.transport.estimates` | `estTrafficLabel = "est. traffic"`, some option `costEstimated` |
| `plans.totals-equal-sum-of-items` | every plan above: `activitiesInr = Σ items.estCostInr × partySize`, `transportInr = Σ legs.costInr`, `totalInr = activities + transport`, all integers |
| `labels.plans.estimates` | every priced plan has the "~₹ est." warning |
| `landmarks.every-city` | every city in the `City` enum (31) has ≥ 1 landmark with lat/lon |

## First results (16 Dec)

### Local production build of base 4d5f9f9 (no keys → rule-based fallback), 16 Dec 2026

```
SmartJourney semifinal smoke → http://localhost:3414

PASS       health.ok — ok=true provider=none (rule-based fallback) demoMode=false commit=local
XPASS      intercity.hyderabad-varanasi.plans-varanasi — parsed city=varanasi, planned varanasi
KNOWN-FAIL unsupported.surat-alone.rejected — planned bengaluru instead of rejecting Surat
KNOWN-FAIL start-time.5pm.departs-after-17 — day-1 leg koramangala→bannerghatta_park departs 09:30
KNOWN-FAIL sightseeing.bannerghatta-1day.more-than-one-transfer — 1 leg(s), 0 visit item(s)
PASS       city.pune.plans-pune — parsed city=pune, planned pune, 12 items, 8 legs, ~₹3387 est.
PASS       city.mysuru.plans-mysuru — parsed city=mysuru, planned mysuru, 12 items, 10 legs, ~₹2379 est.
PASS       city.ooty.plans-ooty — parsed city=ooty, planned ooty, 10 items, 6 legs, ~₹6354 est.
PASS       transport.blr-airport.integer-fares — 2 options, recommended airport_bus ~₹280–280 est., routing=cache
PASS       labels.transport.estimates — estTrafficLabel "est. traffic" and costEstimated options present
PASS       plans.totals-equal-sum-of-items — 7 plans checked
PASS       labels.plans.estimates — 7 plans carry "~₹ est."
PASS       landmarks.every-city — 31 cities, 605 landmarks (min 14 per city)

9 passed, 0 failed, 3 known-failing, 1 known-failing now pass — 17 requests in 8s
XPASS: remove those ids from KNOWN_FAILING in scripts/semifinal-smoke.mjs.
```

The Hyderabad→Varanasi id stays in `KNOWN_FAILING` because production (with an LLM) still fails it; flip it once SF01 is deployed. `--strict` on the same build: 10 passed, 3 failed, exit 1. Against a dead URL (`http://localhost:3999 --timeout 2000`): every check FAILs with `ECONNREFUSED`, exit 1.

### Production https://rack-it-up-zeta.vercel.app (one read-only run), 16 Dec 2026

```
SmartJourney semifinal smoke → https://rack-it-up-zeta.vercel.app

PASS       health.ok — ok=true provider=<configured LLM> demoMode=false commit=63502e6
KNOWN-FAIL intercity.hyderabad-varanasi.plans-varanasi — parsed city=hyderabad, planned hyderabad
KNOWN-FAIL unsupported.surat-alone.rejected — planned mumbai instead of rejecting Surat
KNOWN-FAIL start-time.5pm.departs-after-17 — day-1 leg koramangala→bannerghatta_park departs 09:30
KNOWN-FAIL sightseeing.bannerghatta-1day.more-than-one-transfer — 1 leg(s), 0 visit item(s)
PASS       city.pune.plans-pune — parsed city=pune, planned pune, 12 items, 9 legs, ~₹2706 est.
PASS       city.mysuru.plans-mysuru — parsed city=mysuru, planned mysuru, 12 items, 10 legs, ~₹1644 est.
PASS       city.ooty.plans-ooty — parsed city=ooty, planned ooty, 11 items, 8 legs, ~₹4417 est.
PASS       transport.blr-airport.integer-fares — 2 options, recommended airport_bus ~₹280–280 est., routing=cache
PASS       labels.transport.estimates — estTrafficLabel "est. traffic" and costEstimated options present
PASS       plans.totals-equal-sum-of-items — 7 plans checked
PASS       labels.plans.estimates — 7 plans carry "~₹ est."
PASS       landmarks.every-city — 31 cities, 605 landmarks (min 14 per city)

9 passed, 0 failed, 4 known-failing, 0 known-failing now pass — 17 requests in 42s
```

(Provider name elided.) Production reproduces all four review regressions; Surat was planned as Mumbai there and as Bengaluru on the fallback.

## Limits

- The smoke script checks API behaviour, not the UI (rendering, 360 px layout, themes, languages still need a manual pass).
- Against a deployment with an LLM, parse results can vary run to run; a single FAIL on a city guard is worth one re-run before treating it as a regression.
- Landmark coverage is checked through `?city=all`, which is built from the same per-city loader as `?city=<id>`.
