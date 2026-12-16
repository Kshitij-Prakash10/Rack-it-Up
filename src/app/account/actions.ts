"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { accountDatabase, accountsEnabled, createAccount, loginAccount, revokeAccountSession, sessionCookie, SESSION_MAX_AGE } from "@/lib/accounts/store";
import { GUEST_COOKIE } from "@/lib/accounts/guest";
import { rateLimited } from "@/lib/http/ratelimit";

const credentials = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_-]{3,24}$/),
  password: z.string().min(12).max(128),
});

export async function submitAccount(mode: "login" | "signup", _state: string, form: FormData): Promise<string> {
  if (mode !== "login" && mode !== "signup") return "Choose a valid account action.";
  if (!accountsEnabled()) return "Accounts are unavailable on this deployment.";
  if (rateLimited({ headers: await headers() }, "account", 10)) return "Too many attempts. Try again in a few minutes.";
  const parsed = credentials.safeParse({ username: form.get("username"), password: form.get("password") });
  if (!parsed.success) return "Enter a username with 3–24 letters, numbers, underscores or hyphens and a password with 12–128 characters.";

  try {
    const db = await accountDatabase();
    const { username, password } = parsed.data;
    const token = mode === "signup" ? await createAccount(db, username, password) : await loginAccount(db, username, password);
    if (!token) return mode === "signup" ? "That username is unavailable." : "The username or password is incorrect.";
    const jar = await cookies();
    jar.set(sessionCookie.name, token, { ...sessionCookie.options, maxAge: SESSION_MAX_AGE });
  } catch {
    return "Accounts are temporarily unavailable. Please try again.";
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

/** "Explore as a guest" on the welcome screen: remember the choice for a year, then show the home page. */
export async function continueAsGuest(next: string) {
  const jar = await cookies();
  jar.set(GUEST_COOKIE, "1", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 365 * 24 * 60 * 60 });
  redirect(next === "/explore" ? "/explore" : "/");
}
