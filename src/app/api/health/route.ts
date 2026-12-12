import { NextResponse } from "next/server";
import { AI_KEY_ENVS, providerSummary } from "@/lib/ai/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  const envPresent: Record<string, boolean> = {};
  for (const k of [...AI_KEY_ENVS, "AI_PROVIDER", "AI_MODEL", "ORS_API_KEY", "DEMO_MODE"]) envPresent[k] = Boolean(process.env[k]);
  return NextResponse.json({
    ok: true,
    ...providerSummary(),
    demoMode: process.env.DEMO_MODE === "true",
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
    envPresent,
    time: new Date().toISOString(),
  });
}
