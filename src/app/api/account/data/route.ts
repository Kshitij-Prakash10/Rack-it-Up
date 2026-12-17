import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { cleanSaved, SaveRequest } from "@/lib/accounts/savedData";
import { accountDatabase, accountsEnabled, findSessionUser, readAccountData, sessionCookie, writeAccountData } from "@/lib/accounts/store";
import { rateLimited } from "@/lib/http/ratelimit";
import { errorResponse, parseBody } from "@/lib/http/respond";

export const runtime = "nodejs";
export const maxDuration = 15;

const MAX_BYTES = 64 * 1024;
const PRIVATE = { "Cache-Control": "private, no-store" };
const signedOut = () => errorResponse(401, "signed_out", "Sign in to use your account.", false, PRIVATE);
const unavailable = () => errorResponse(503, "accounts_unavailable", "Accounts are temporarily unavailable.", false, PRIVATE);

/** The signed-in user and database; null when signed out. Throws when the database can't be reached. */
async function session() {
  const token = (await cookies()).get(sessionCookie.name)?.value;
  if (!token || !accountsEnabled()) return null;
  const db = await accountDatabase();
  const user = await findSessionUser(db, token);
  return user ? { db, user } : null;
}

/** Everything saved to the signed-in account. */
export async function GET(req: Request) {
  const limited = rateLimited(req, "account-read");
  if (limited) return limited;
  try {
    const s = await session();
    if (!s) return signedOut();
    return NextResponse.json({ user: s.user.id, data: cleanSaved(await readAccountData(s.db, s.user.id)) }, { headers: PRIVATE });
  } catch {
    return unavailable();
  }
}

/** Replace one saved item. The session cookie is SameSite=Lax, so other sites can't send this. */
export async function PUT(req: Request) {
  const limited = rateLimited(req, "account-write", 120);
  if (limited) return limited;
  const body = await parseBody(req, SaveRequest, MAX_BYTES);
  if (!body.ok) return body.response;
  try {
    const s = await session();
    if (!s) return signedOut();
    await writeAccountData(s.db, s.user.id, body.data.key, body.data.value);
    return NextResponse.json({ ok: true }, { headers: PRIVATE });
  } catch {
    return unavailable();
  }
}
