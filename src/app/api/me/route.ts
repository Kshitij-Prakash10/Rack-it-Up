import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { DataWrite } from "@/lib/accounts/data";
import { googleEnabled } from "@/lib/accounts/google";
import { accountDatabase, accountsEnabled, DATA_KEYS, findSessionUser, readAccountData, sessionCookie, writeAccountData } from "@/lib/accounts/store";
import { rateLimited } from "@/lib/http/ratelimit";
import { errorResponse, parseBody } from "@/lib/http/respond";

export const runtime = "nodejs";
export const maxDuration = 10;

const NO_STORE = { "Cache-Control": "private, no-store" };
async function sessionUser() {
  const token = (await cookies()).get(sessionCookie.name)?.value;
  if (!token || !accountsEnabled()) return null;
  const db = await accountDatabase();
  const user = await findSessionUser(db, token);
  return user ? { db, user } : null;
}

/** Who is signed in (if anyone), which sign-in options exist, and their synced data. */
export async function GET(req: Request) {
  const limited = rateLimited(req, "me");
  if (limited) return limited;
  const options = { accounts: accountsEnabled(), google: googleEnabled() };
  try {
    const s = await sessionUser();
    if (!s) return NextResponse.json({ signedIn: false, options }, { headers: NO_STORE });
    const { id: accountId, ...profile } = s.user;
    return NextResponse.json({ signedIn: true, options, user: profile, data: await readAccountData(s.db, accountId) }, { headers: NO_STORE });
  } catch {
    // Database down: behave like a guest so the site keeps working.
    return NextResponse.json({ signedIn: false, options, degraded: true }, { headers: NO_STORE });
  }
}

/** Save one data key for the signed-in user. Same-origin only. */
export async function PUT(req: Request) {
  const limited = rateLimited(req, "me");
  if (limited) return limited;
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(req.url).origin) return errorResponse(403, "forbidden", "Cross-site request refused");
  const parsed = await parseBody(req, DataWrite, 64 * 1024);
  if (!parsed.ok) return parsed.response;
  try {
    const s = await sessionUser();
    if (!s) return errorResponse(401, "signed_out", "Sign in to sync your data");
    await writeAccountData(s.db, s.user.id, parsed.data.key, parsed.data.value);
    return NextResponse.json({ ok: true, key: parsed.data.key, keys: DATA_KEYS }, { headers: NO_STORE });
  } catch {
    return errorResponse(503, "accounts_unavailable", "Accounts are temporarily unavailable", true);
  }
}
