import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { exchangeCode, googleEnabled, OAUTH_COOKIE, OAUTH_MAX_AGE, readPending, redirectUri } from "@/lib/accounts/google";
import { accountDatabase, findSessionUser, sessionCookie, SESSION_MAX_AGE, signInWithIdentity } from "@/lib/accounts/store";
import { rateLimited } from "@/lib/http/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 20;

/** Step 2: Google sends the user back here with ?code&state. Check state, exchange the code, sign in or create the account. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const back = (error: string, why: string) => {
    // Reason only (no codes, tokens or emails), so failures are diagnosable in the Vercel logs.
    console.warn(`[google-signin] ${error}: ${why} (host ${url.host})`);
    return NextResponse.redirect(new URL(`/login?error=${error}`, req.url), 303);
  };
  const jar = await cookies();
  const pending = readPending(jar.get(OAUTH_COOKIE)?.value);
  const state = url.searchParams.get("state");
  const saved = pending.find((p) => p.state === state);
  // Use this attempt once; keep any other attempts that are still in flight.
  const rest = pending.filter((p) => p !== saved);
  if (rest.length) jar.set(OAUTH_COOKIE, JSON.stringify(rest), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: OAUTH_MAX_AGE });
  else jar.delete(OAUTH_COOKIE);

  if (!googleEnabled()) return back("google_unavailable", "not configured");
  if (rateLimited(req, "account", 10)) return back("rate_limited", "too many attempts");
  if (url.searchParams.get("error")) return back("google_cancelled", `google said ${url.searchParams.get("error")?.slice(0, 40)}`);

  const code = url.searchParams.get("code");
  if (!saved || !code) {
    // A reload or back-button visit after a successful sign-in: just carry on.
    const token = jar.get(sessionCookie.name)?.value;
    if (token) {
      const user = await accountDatabase().then((db) => findSessionUser(db, token)).catch(() => null);
      if (user) return NextResponse.redirect(new URL("/dashboard", req.url), 303);
    }
    return back("google_expired", !code ? "no code" : pending.length ? `state not among ${pending.length} pending` : "no sign-in cookie on this host");
  }

  try {
    const profile = await exchangeCode(code, saved, redirectUri(req.url));
    const token = await signInWithIdentity(await accountDatabase(), { provider: "google", ...profile });
    jar.set(sessionCookie.name, token, { ...sessionCookie.options, maxAge: SESSION_MAX_AGE });
  } catch (e) {
    return back("google_failed", e instanceof Error ? e.message.slice(0, 120) : "unknown");
  }
  return NextResponse.redirect(new URL(saved.next, req.url), 303);
}
