# Cross-module interfaces (build-time agreement)

API request/response contracts are the Zod schemas in `src/lib/schemas/` (frozen; see ARCHITECTURE §3 for intent, the code is the truth where they differ). This file fixes the **in-process** interfaces between features so owners can build in parallel.

## Hero landmark IDs (Bengaluru) — must exist in `data/seed/bengaluru/landmarks.json`

`blr_airport`, `indiranagar`, `mg_road`, `majestic`, `cubbon_park`, `lalbagh`, `koramangala`, `church_street`, `bangalore_palace`, `vv_puram`, `ulsoor_lake`, `commercial_street`, `iskcon`, `tipu_palace`, `malleshwaram`, `jayanagar`

Hero leg: `blr_airport` → `indiranagar` at `22:00`.

## `@/lib/seed/load` (owner C)

Seed JSON is imported statically (`import x from "../../../data/seed/bengaluru/landmarks.json"`) so Vercel bundles it — never read seed files with `fs` at runtime.

```ts
type LandmarkKind = "airport" | "station" | "bus_stand" | "hostel_area" | "attraction" | "food" | "market" | "area" | "park";
interface Landmark {
  id: string; name: string; aliases: string[];   // lowercase aliases incl. Hinglish/short forms ("airport", "kia", "majestic")
  lat: number; lon: number; area: string; kind: LandmarkKind;
  publicPickup: boolean;                         // safe, public meeting point
  metroStation: string | null;                   // nearest metro station name, null if none within ~1.5 km
  metroAccessKm: number | null;                  // walk/auto distance to that station
}
interface Place {                                // itinerary candidates
  id: string; landmarkId: string; name: string;
  kind: "visit" | "food" | "stay";
  interests: string[];                           // e.g. ["history","food","nature","shopping","nightlife","culture","spiritual"]
  costInr: number; costEstimated: boolean;       // entry/meal per person
  durationMin: number; bestSlots: TimeSlot[];
}
getLandmarks(city: City): Landmark[]
getLandmark(city: City, id: string): Landmark | undefined
resolveLandmark(city: City, text: string): Landmark | null   // alias / fuzzy name match, code-only
getPlaces(city: City): Place[]
```

`GET /api/landmarks?city=bengaluru` → `{ landmarks: Array<Pick<Landmark,"id"|"name"|"area"|"kind"|"lat"|"lon"|"publicPickup">> }` (owner C).

## `@/features/transport` (owner C)

```ts
// Full comparison used by /api/transport. network=false → no OSRM/Open-Meteo calls
// (committed cache or haversine only); withReason=false → template reason, no LLM.
compareLeg(req: TransportRequest, opts?: { network?: boolean; withReason?: boolean }): Promise<TransportResponse>

// Pure fare helper (no I/O)
fareFor(city: City, mode: Mode, km: number, departAt: string): { minInr: number; maxInr: number; estimated: boolean }
```

Planner and matcher call `compareLeg(..., { network: false, withReason: false })` so a multi-leg plan stays fast and never depends on external APIs.

Built on `compareLeg`, one file each:

```ts
compareDepartures(req, opts?): Promise<DepartureTimes>    // departures.ts: our pick at seven times, and a better one if any
cheapestByVehicle(req, opts?): Promise<VehicleFares>      // vehicles.ts: lowest fare per vehicle
fareCheck(req, opts?): Promise<FareCheck | null>          // vehicles.ts: a driver's quote against our estimate
reachWithin(req): Promise<Reach>                          // reach.ts: places a fare budget covers
```

## `@/lib/geo/route` (owner C)

```ts
// Committed cache (data/cache/osrm/<city>.json), else haversine × detour. No network, no in-memory OSRM memo.
offlineRoute(q: RouteQuery): RouteResult
// Cache → OSRM (only when network: true) → haversine.
getRoute(q: RouteQuery & { network?: boolean }): Promise<RouteResult>
```

The planner prices plan legs offline and its rebudget alternatives with `offlineRoute`, so Plan and rebudget always agree (#11, #14). Every landmark pair in all 35 cities is cached, so Move shows the same distance as the Plan row.

## Budget rule (owner A)

`withinBudget` (plan) and `feasible` (rebudget) both mean **`totalInr ≤ budgetInr`** (no tolerance). An over-budget plan is auto-fitted with one rebudget pass. Rebudget's night rule never swaps into a > 500 m walk or any bus (incl. the 24 h airport bus) on a night leg; see ARCHITECTURE §3.4.

## `/move` query params (owner B)

`/move?from=<landmarkId>&to=<landmarkId>&at=HH:MM&party=1..6&pref=balanced|cheapest|fastest|greenest|safest&safety=high|standard`. The Plan's Compare link sets all six from the trip (e.g. `/move?from=blr_airport&to=indiranagar&at=22%3A00&party=1&pref=balanced&safety=high`); `/move` reads them (#15) and falls back to defaults for missing or invalid values.

## `@/features/matcher` (owner D)

```ts
findCompanions(req: MatchRequest, opts?: { withWhy?: boolean }): Promise<MatchResponse>
computeSplit(i: SplitInput): Split   // pure; riders = min(1 + companions, CAPACITY[vehicle]) (auto 3, cab 4)
```
`split.riders` is the rider count used. `split.cheaperThanSolo` is true only if `perHeadMaxInr < bestSoloInr`.
Profiles live in `data/seed/bengaluru/profiles.json` (validated with `Profile` schema), loaded by the matcher itself.

## `@/features/planner` (owner A)

```ts
parseRequest(req: ParseRequest): Promise<ParseResponse>          // LLM → rule-based fallback (source "fallback")
buildPlan(constraints: Constraints): Promise<PlanResponse>        // LLM draft → template fallback; code owns numbers
rebudget(req: RebudgetRequest): RebudgetResponse                  // deterministic, no LLM, no I/O beyond seed
rescueTrip(itinerary, constraints, change, keep): Promise<RescueResult>   // rescue.ts: late arrival or early finish, no LLM
```

`POST /api/plan` returns `400 unsupported_location` for a city with no itinerary data or an explicit starting point or destination that cannot be resolved. A one-day request with two named endpoints and no sightseeing interests or lodging destination produces a direct transfer. Sightseeing itineraries keep the named starting point and route to a named transport hub as the final stop.

## Accounts (`@/lib/accounts`, `components/site/SessionProvider`)

`currentUser()` returns the signed-in user for a request, or null. In the browser, read and write saved data with `useStored` (`components/explore/useStored.ts`); `SessionProvider` syncs the keys listed in its `SYNCED` table to `/api/me`. To sync something new, add it to `SYNCED`, to `DataWrite` in `lib/accounts/data.ts` and to `DATA_KEYS` in `store.ts`. See ARCHITECTURE §3.9.

## Route handlers (thin)

The full list is in ARCHITECTURE §3. Each: `export const runtime = "nodejs"`, `maxDuration = 30` (`/api/plan`: 60), `parseBody` from `@/lib/http/respond`, `rateLimited` from `@/lib/http/ratelimit` on LLM routes, error shape via `errorResponse`.

## Working in one tree

Several agents edit this checkout at once. Touch only your own folders. **Don't** add dependencies, edit `package.json`/lockfile/config, or run `git commit`/`git stash`/`git checkout`. If `pnpm typecheck` fails only in someone else's files, ignore it; run your own tests with `pnpm vitest run <path>`.
