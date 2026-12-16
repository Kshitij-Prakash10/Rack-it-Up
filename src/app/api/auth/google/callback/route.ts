import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { exchangeCode, googleEnabled, OAUTH_COOKIE, OAuthStateSchema, redirectUri } from "@/lib/accounts/google";
import { accountDatabase, sessionCookie, SESSION_MAX_AGE, signInWithIdentity } from "@/lib/accounts/store";
import { rateLimited } from "@/lib/http/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 20;

/** Step 2: Google sends the user back here with ?code&state. Check state, exchange the code, sign in or create the account. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const back = (error: string) => NextResponse.redirect(new URL(`/login?error=${error}`, req.url), 303);
  const jar = await cookies();
  const raw = jar.get(OAUTH_COOKIE)?.value;
  jar.delete(OAUTH_COOKIE);

  if (!googleEnabled()) return back("google_unavailable");
  if (rateLimited(req, "account", 10)) return back("rate_limited");
  if (url.searchParams.get("error")) return back("google_cancelled");

  let saved;
  try {
    saved = OAuthStateSchema.parse(JSON.parse(raw ?? ""));
  } catch {
    return back("google_expired");
  }
  const code = url.searchParams.get("code");
  if (!code || url.searchParams.get("state") !== saved.state) return back("google_expired");

  try {
    const profile = await exchangeCode(code, saved, redirectUri(req.url));
    const token = await signInWithIdentity(await accountDatabase(), { provider: "google", ...profile });
    jar.set(sessionCookie.name, token, { ...sessionCookie.options, maxAge: SESSION_MAX_AGE });
  } catch {
    return back("google_failed");
  }
  return NextResponse.redirect(new URL(saved.next, req.url), 303);
}
