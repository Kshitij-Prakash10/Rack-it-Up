"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { AccountError } from "@/components/account/copy";
import { accountDatabase, accountsEnabled, createAccount, loginAccount, revokeAccountSession, sessionCookie, SESSION_MAX_AGE } from "@/lib/accounts/store";
import { rateLimited } from "@/lib/http/ratelimit";

const credentials = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_-]{3,24}$/),
  password: z.string().min(12).max(128),
});

export async function submitAccount(mode: "login" | "signup", _state: AccountError | null, form: FormData): Promise<AccountError> {
  if (mode !== "login" && mode !== "signup") return "invalid";
  if (!accountsEnabled()) return "disabled";
  if (rateLimited({ headers: await headers() }, "account", 10)) return "rateLimited";
  const parsed = credentials.safeParse({ username: form.get("username"), password: form.get("password") });
  if (!parsed.success) return "invalid";

  try {
    const db = await accountDatabase();
    const { username, password } = parsed.data;
    const token = mode === "signup" ? await createAccount(db, username, password) : await loginAccount(db, username, password);
    if (!token) return mode === "signup" ? "taken" : "wrong";
    const jar = await cookies();
    jar.set(sessionCookie.name, token, { ...sessionCookie.options, maxAge: SESSION_MAX_AGE });
  } catch {
    return "unavailable";
  }
  redirect("/home");
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(sessionCookie.name)?.value;
  // Clear the cookie even if the database is unreachable, so signing out always works.
  if (token && accountsEnabled()) await accountDatabase().then((db) => revokeAccountSession(db, token)).catch(() => undefined);
  jar.set(sessionCookie.name, "", { ...sessionCookie.options, maxAge: 0 });
  redirect("/");
}
