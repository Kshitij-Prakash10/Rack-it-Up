import { NextResponse } from "next/server";
import { accountsEnabled } from "@/lib/accounts/store";
import { healthMode, primaryProvider, readiness } from "./diagnostics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Minimal, truthful health: readiness (seed + fallback planner), commit, planner mode,
 * accounts on/off, city count. Never lists env var names or values.
 * `provider`, `fallbackProvider`, `demoMode` and `envPresent` stay only for the frozen
 * HealthResponse contract: `fallbackProvider` is always null and `envPresent` always {}.
 */
export function GET() {
  const { ok, cities } = readiness();
  const mode = healthMode();
  return NextResponse.json(
    {
      ok,
      commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
      mode,
      // True only when the accounts database is configured (Vercel needs a libsql:// URL plus a token).
      accounts: accountsEnabled(),
      cities,
      time: new Date().toISOString(),
      demoMode: mode === "demo",
      provider: primaryProvider(mode),
      fallbackProvider: null,
      envPresent: {},
    },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
