import { NextResponse } from "next/server";
import { AI_KEY_ENVS, demoMode, providerSummary } from "@/lib/ai/providers";
import { accountsEnabled } from "@/lib/accounts/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** A local liveness and configuration snapshot. Dependencies are checked separately. */
export function GET() {
  const providers = providerSummary();
  const demo = demoMode();
  const accounts = accountsEnabled();
  const envPresent = Object.fromEntries(
    AI_KEY_ENVS.map((name) => [name, Boolean(process.env[name])]),
  );

  return NextResponse.json({
    ok: true,
    ...providers,
    demoMode: demo,
    accounts,
    capabilities: {
      ai: demo ? "demo" : providers.provider ? "configured_unverified" : "fallback_only",
      accounts: accounts ? "configured_unverified" : "disabled",
    },
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
    envPresent,
    time: new Date().toISOString(),
  }, {
    headers: { "Cache-Control": "no-store" },
  });
}
