import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { addPending, authorizationUrl, canonicalStart, googleEnabled, newOAuthState, OAUTH_COOKIE, OAUTH_MAX_AGE, readPending, redirectUri } from "@/lib/accounts/google";
import { rateLimited } from "@/lib/http/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 10;

/** Step 1 of "Continue with Google": remember state/PKCE/nonce in a short-lived httpOnly cookie, then go to Google. */
export async function GET(req: Request) {
  const back = (error: string) => NextResponse.redirect(new URL(`/login?error=${error}`, req.url), 303);
  if (!googleEnabled()) return back("google_unavailable");

  // Google returns to AUTH_URL's host; start there too, or the cookie set below would be on another host.
  const bounce = canonicalStart(req.url, req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
  if (bounce) return NextResponse.redirect(bounce, 307);

  if (rateLimited(req, "account", 10)) return back("rate_limited");

  const s = newOAuthState(new URL(req.url).searchParams.get("next") ?? "/dashboard");
  const jar = await cookies();
  jar.set(OAUTH_COOKIE, JSON.stringify(addPending(readPending(jar.get(OAUTH_COOKIE)?.value), s)), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: OAUTH_MAX_AGE,
  });
  return NextResponse.redirect(authorizationUrl(s, redirectUri(req.url)), 303);
}
