import { NextResponse } from "next/server";
import { AI_KEY_ENVS, demoMode, providerSummary } from "@/lib/ai/providers";
import { googleEnabled } from "@/lib/accounts/google";
import { accountsEnabled } from "@/lib/accounts/store";
import { atlasStats } from "@/features/explore";
import { City } from "@/lib/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  const envPresent: Record<string, boolean> = {};
  for (const k of [...AI_KEY_ENVS, "AI_PROVIDER", "AI_MODEL", "ORS_API_KEY", "AUTH_DATABASE_URL", "AUTH_DATABASE_TOKEN", "TURSO_DATABASE_URL", "TURSO_AUTH_TOKEN", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "AUTH_URL"]) envPresent[k] = Boolean(process.env[k]);
  return NextResponse.json({
    ok: true,
    ...providerSummary(),
    demoMode: demoMode(),
    // True only when the accounts database is configured (Vercel needs a libsql:// URL plus a token).
    accounts: accountsEnabled(),
    // "Continue with Google" works only with GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET and the accounts database.
    google: googleEnabled(),
    // Cities with full Plan → Move → Match pricing, and the Explore India atlas size.
    cities: City.options,
    atlas: atlasStats(),
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
    envPresent,
    time: new Date().toISOString(),
  });
}
