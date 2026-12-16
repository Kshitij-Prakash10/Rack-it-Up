# Semifinal: `/api/health` (SF13)

## Response

`GET /api/health` is `force-dynamic`, `Cache-Control: no-store`, and makes no LLM or network calls.
It reads env flags and the bundled seed only.

```json
{"ok":true,"commit":"abcdef1","mode":"fallback","accounts":false,"cities":31,"time":"2026-12-16T06:40:08.328Z",
 "demoMode":false,"provider":null,"fallbackProvider":null,"envPresent":{}}
```

| Field | Meaning |
|---|---|
| `ok` | `true` only if every supported city's seed (landmarks, places, tariffs, OSRM cache) loads and Zod-validates **and** the rule-based fallback parser + template planner builds a 1-day plan for it. Otherwise `false` with HTTP **503**. |
| `commit` | First 7 chars of `VERCEL_GIT_COMMIT_SHA`, or `null` locally. |
| `mode` | `"demo"` if `DEMO_MODE=true`; else `"ai"` if a provider key resolves; else `"fallback"` (rule-based). |
| `accounts` | Accounts database configured (same check as `accountsEnabled()`). |
| `cities` | Number of cities that passed the readiness check (31 today). |
| `time` | Server time, ISO 8601. |
| `demoMode` | Legacy, equals `mode === "demo"`. |
| `provider` | Legacy. Provider family of the primary AI path (`"groq"`, `"google"`, ...) in `ai` mode, else `null`. No model id. |
| `fallbackProvider` | Legacy, always `null` (no longer reported). |
| `envPresent` | Legacy, always `{}` (no env var names are listed any more). |

The legacy fields remain because `HealthResponse` in `src/lib/schemas/common.ts` (frozen) still requires them and
`src/app/api/demo.test.ts` parses the body with it. Removing them needs a `schema:` PR.

A failed city is logged server-side as `[health] seed or fallback planner not ready for city <city>`; the error
text is not logged or returned.

## Fallback drill (local, no keys)

```bash
flock /home/user/sf/.build.lock pnpm build
pnpm start -p 3413 &                       # no .env.local -> no keys
curl -s localhost:3413/api/health          # expect ok:true, mode:"fallback", cities:31, HTTP 200
DEMO_MODE=true pnpm start -p 3413 &        # (after stopping the first)
curl -s localhost:3413/api/health          # expect mode:"demo", demoMode:true
```

Observed on the SF13 build (16 Dec 2026): fallback run `200`, `{"ok":true,...,"mode":"fallback","cities":31,...}`;
demo run `{"ok":true,...,"mode":"demo","demoMode":true,...}`. First call ~0.35 s (seed validation, memoised), then ~0.02-0.03 s.

On prod, a healthy deploy shows `ok:true`, `mode:"ai"`, the expected `provider` family, `accounts:true` if Turso is set,
and `commit` equal to the deployed SHA. `mode:"fallback"` on prod means no key resolved.

## Tests

- `src/app/api/health/route.test.ts`: 200/ok in fallback; body has no env var names or key values; 503 + `ok:false`
  when a city's seed load is mocked to throw.
- `src/lib/ai/semifinalDiagnostics.test.ts`: mode selection with stubbed env (no keys -> fallback, `DEMO_MODE=true`
  -> demo, each key -> ai).

`src/app/api/guards.test.ts` ("preserves key-presence flags") asserts `envPresent.GROQ_API_KEY === false`, which is the
leak this change removes. It needs updating by its owner, e.g.
`expect(await health().json()).toMatchObject({ demoMode: false, mode: "fallback", envPresent: {} });`
