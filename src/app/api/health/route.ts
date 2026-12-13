import { NextResponse } from "next/server";
import { AI_KEY_ENVS, demoMode, providerSummary } from "@/lib/ai/providers";
import { accountsEnabled } from "@/lib/accounts/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  const envPresent: Record<string, boolean> = {};
  for (const k of [...AI_KEY_ENVS, "AI_PROVIDER", "AI_MODEL", "ORS_API_KEY", "AUTH_DATABASE_URL", "AUTH_DATABASE_TOKEN", "TURSO_DATABASE_URL", "TURSO_AUTH_TOKEN"]) envPresent[k] = Boolean(process.env[k]);
  return NextResponse.json({
    ok: true,
    ...providerSummary(),
    demoMode: demoMode(),
    // True only when the accounts database is configured (Vercel needs a libsql:// URL plus a token).
    accounts: accountsEnabled(),
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
    envPresent,
    time: new Date().toISOString(),
  });
}
