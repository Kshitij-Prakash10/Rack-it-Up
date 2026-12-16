import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { accountsEnabled } from "./store";

/**
 * "Continue with Google" — OpenID Connect authorization-code flow with PKCE, using plain fetch (no SDK).
 * Needs GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET (server-side only) and the accounts database.
 */

const AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
export const OAUTH_COOKIE = "sj_oauth";
export const OAUTH_MAX_AGE = 15 * 60;
/** How many sign-in attempts we remember at once (double-clicks, a second tab, a retry after a Google error page). */
const MAX_PENDING = 3;
const TIMEOUT_MS = 10_000;

function clientId() {
  return process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
}
function clientSecret() {
  return process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
}

export function googleEnabled(): boolean {
  return accountsEnabled() && Boolean(clientId() && clientSecret());
}

/** Public origin for the redirect URI: AUTH_URL if set (must match Google Console), else the request's own origin. */
export function redirectUri(requestUrl: string): string {
  const configured = process.env.AUTH_URL?.trim();
  const origin = configured ? new URL(configured).origin : new URL(requestUrl).origin;
  return `${origin}/api/auth/google/callback`;
}

const b64url = (buf: Buffer) => buf.toString("base64url");

export interface OAuthState {
  state: string;
  verifier: string;
  nonce: string;
  next: string;
}

export function newOAuthState(next: string): OAuthState {
  return { state: b64url(randomBytes(24)), verifier: b64url(randomBytes(48)), nonce: b64url(randomBytes(24)), next: safeNext(next) };
}

export const OAuthStateSchema = z.object({
  state: z.string().min(16).max(128),
  verifier: z.string().min(43).max(128),
  nonce: z.string().min(16).max(128),
  next: z.string().max(200),
});

/** Read the pending attempts from the cookie (also accepts the single-object format of earlier deployments). */
export function readPending(raw: string | undefined): OAuthState[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [parsed];
    return list.flatMap((x) => {
      const r = OAuthStateSchema.safeParse(x);
      return r.success ? [r.data] : [];
    });
  } catch {
    return [];
  }
}

/** Add a new attempt, keeping the most recent few. */
export function addPending(existing: OAuthState[], s: OAuthState): OAuthState[] {
  return [...existing.filter((x) => x.state !== s.state), s].slice(-MAX_PENDING);
}

/**
 * Where the sign-in must start so the cookie lands on the same host Google returns to.
 * `host` is the address the browser used (X-Forwarded-Host on Vercel, else Host), not req.url's,
 * which a Node server may build from its own hostname. Bounces at most once (`bounced=1`).
 * Returns the URL to go to, or null to carry on here.
 */
export function canonicalStart(requestUrl: string, host: string | null): string | null {
  const configured = process.env.AUTH_URL?.trim();
  if (!configured || !host) return null;
  const want = new URL(configured);
  const here = new URL(requestUrl);
  if (here.searchParams.has("bounced") || host.toLowerCase() === want.host.toLowerCase()) return null;
  here.searchParams.set("bounced", "1");
  return `${want.origin}${here.pathname}${here.search}`;
}

/** Only same-site relative paths ("/plan?q=…"), never "//evil.com" or absolute URLs. */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/account";
  return next.slice(0, 200);
}

export function authorizationUrl(s: OAuthState, redirect: string): string {
  const url = new URL(AUTH_ENDPOINT);
  url.search = new URLSearchParams({
    client_id: clientId(),
    redirect_uri: redirect,
    response_type: "code",
    scope: "openid email profile",
    state: s.state,
    nonce: s.nonce,
    code_challenge: b64url(createHash("sha256").update(s.verifier).digest()),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return url.toString();
}

const IdTokenClaims = z.object({
  iss: z.string(),
  aud: z.union([z.string(), z.array(z.string())]),
  sub: z.string().min(1).max(255),
  exp: z.number(),
  nonce: z.string().optional(),
  email: z.string().max(320).optional(),
  email_verified: z.union([z.boolean(), z.string()]).optional(),
  name: z.string().max(200).optional(),
});

export interface GoogleProfile {
  subject: string;
  email: string | null;
  displayName: string | null;
}

/**
 * Validate the ID token's claims. The token came straight from Google's token endpoint over TLS in this
 * server-to-server exchange, so (per OpenID Connect Core §3.1.3.7) TLS stands in for the signature check;
 * we still check issuer, audience, expiry and our nonce.
 */
export function profileFromIdToken(idToken: string, expected: { clientId: string; nonce: string; nowSec: number }): GoogleProfile {
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("Malformed ID token");
  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch {
    throw new Error("Malformed ID token");
  }
  const c = IdTokenClaims.parse(payload);
  const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
  if (!ISSUERS.includes(c.iss)) throw new Error("Wrong issuer");
  if (!aud.includes(expected.clientId)) throw new Error("Wrong audience");
  if (c.exp <= expected.nowSec) throw new Error("Expired ID token");
  if (c.nonce !== expected.nonce) throw new Error("Nonce mismatch");
  const verified = c.email_verified === true || c.email_verified === "true";
  return {
    subject: c.sub,
    email: verified && c.email ? c.email.toLowerCase() : null,
    displayName: c.name?.trim() || null,
  };
}

/** Exchange the authorization code for tokens (10 s timeout), then read the profile from the ID token. */
export async function exchangeCode(code: string, s: OAuthState, redirect: string): Promise<GoogleProfile> {
  console.log({
  clientId: process.env.GOOGLE_CLIENT_ID?.slice(0, 20),
  hasSecret: !!process.env.GOOGLE_CLIENT_SECRET,
  redirect,
});
  const res = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId(),
      client_secret: clientSecret(),
      redirect_uri: redirect,
      grant_type: "authorization_code",
      code_verifier: s.verifier,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) {
    // Google's error code (e.g. redirect_uri_mismatch, invalid_grant) is safe to log; never the body.
    const err = await res.json().then((j: { error?: unknown }) => (typeof j.error === "string" ? j.error.slice(0, 40) : "")).catch(() => "");
    throw new Error(`Token endpoint returned ${res.status}${err ? ` ${err}` : ""}`);
  }
  const body = z.object({ id_token: z.string().min(10) }).parse(await res.json());
  return profileFromIdToken(body.id_token, { clientId: clientId(), nonce: s.nonce, nowSec: Math.floor(Date.now() / 1000) });
}
