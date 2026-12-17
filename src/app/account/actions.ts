"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { accountDatabase, accountsEnabled, createAccount, loginAccount, revokeAccountSession, sessionCookie, SESSION_MAX_AGE } from "@/lib/accounts/store";
import { rateLimited } from "@/lib/http/ratelimit";
import { getMessages } from "@/i18n/server";

const credentials = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_-]{3,24}$/),
  password: z.string().min(12).max(128),
});

export async function submitAccount(mode: "login" | "signup", _state: string, form: FormData): Promise<string> {
  const e = (await getMessages()).t.auth.action;
  if (mode !== "login" && mode !== "signup") return e.invalidAction;
  if (!accountsEnabled()) return e.unavailable;
  if (rateLimited({ headers: await headers() }, "account", 10)) return e.rateLimited;
  const parsed = credentials.safeParse({ username: form.get("username"), password: form.get("password") });
  if (!parsed.success) return e.invalid;

  try {
    const db = await accountDatabase();
    const { username, password } = parsed.data;
    const token = mode === "signup" ? await createAccount(db, username, password) : await loginAccount(db, username, password);
    if (!token) return mode === "signup" ? e.taken : e.wrong;
    const jar = await cookies();
    jar.set(sessionCookie.name, token, { ...sessionCookie.options, maxAge: SESSION_MAX_AGE });
  } catch {
    return e.down;
  }
  redirect("/dashboard");
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(sessionCookie.name)?.value;
  // Clear the cookie even if the database is unreachable, so signing out always works.
  if (token && accountsEnabled()) await accountDatabase().then((db) => revokeAccountSession(db, token)).catch(() => undefined);
  jar.set(sessionCookie.name, "", { ...sessionCookie.options, maxAge: 0 });
  redirect("/");
}

/** "Continue as guest" on the landing page: no account, nothing stored on the server. */
export async function continueAsGuest(next: string) {
  redirect(next === "/explore" ? "/explore" : "/home");
}
