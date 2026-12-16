# Preview health checks

`GET /api/health` returns HTTP 200 when the web process can serve the request. Compare `commit` with the expected deployment. Use `capabilities` to identify how the preview is configured.

| Field | Value | Meaning |
| --- | --- | --- |
| `capabilities.ai` | `configured_unverified` | At least one provider is selected by the app. |
| `capabilities.ai` | `fallback_only` | The app will use deterministic fallback behavior. |
| `capabilities.ai` | `demo` | Demo mode is selected. |
| `capabilities.accounts` | `configured_unverified` | The account backend is configured. |
| `capabilities.accounts` | `disabled` | The account backend is disabled for this deployment. |

The endpoint performs no requests to the model, routing provider or accounts database. The existing provider names, account configuration flag and provider-key presence flags stay available for current consumers. Database, model override and routing configuration flags have been removed.

## Before a demo

1. Open a preview and request `/api/health`. Confirm the expected revision, AI mode and account setting. Repeat after changing preview configuration so you can rule out a stale response.
2. On a test preview without provider credentials, run the Bengaluru demo journey using a synthetic prompt. Confirm that Plan completes with fallback estimates and that Move compares the same leg. Repeat with demo mode selected and confirm the demo behavior.
3. On a test preview with accounts disabled, open the login and signup pages and confirm their unavailable state. Use existing monitoring or a dedicated test database to verify configured account connectivity separately.
4. Confirm the forecast and routing source only through the relevant journey. Avoid periodic calls to paid models and avoid database writes when polling health.

The focused suite is `pnpm exec vitest run src/app/api/health/route.test.ts src/app/api/guards.test.ts`.
