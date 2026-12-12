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

## `@/features/matcher` (owner D)

```ts
findCompanions(req: MatchRequest, opts?: { withWhy?: boolean }): Promise<MatchResponse>
```
Profiles live in `data/seed/bengaluru/profiles.json` (validated with `Profile` schema), loaded by the matcher itself.

## `@/features/planner` (owner A)

```ts
parseRequest(req: ParseRequest): Promise<ParseResponse>          // LLM → rule-based fallback (source "fallback")
buildPlan(constraints: Constraints): Promise<PlanResponse>        // LLM draft → template fallback; code owns numbers
rebudget(req: RebudgetRequest): RebudgetResponse                  // deterministic, no LLM, no I/O beyond seed
```

## Route handlers (thin)

`/api/health` (done), `/api/landmarks` (C), `/api/transport` (C), `/api/match` (D), `/api/parse`, `/api/plan`, `/api/plan/rebudget` (A). Each: `export const runtime = "nodejs"`, `maxDuration = 30`, `parseBody` from `@/lib/http/respond`, `rateLimited` from `@/lib/http/ratelimit` on LLM routes, error shape via `errorResponse`.

## Working in one tree

Several agents edit this checkout at once. Touch only your own folders. **Do not** add dependencies, edit `package.json`/lockfile/config, or run `git commit`/`git stash`/`git checkout`. If `pnpm typecheck` fails only in someone else's files, ignore it; run your own tests with `pnpm vitest run <path>`.
