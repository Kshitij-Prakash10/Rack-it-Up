"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitAccount } from "@/app/account/actions";
import { Button, Card } from "@/components/ui";

const inputClass = "mt-1 block w-full rounded-xl border border-line bg-paper px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-metro";

export function AccountForm({ mode, enabled }: { mode: "login" | "signup"; enabled: boolean }) {
  const [error, action, pending] = useActionState(submitAccount.bind(null, mode), "");
  const signup = mode === "signup";
  const title = signup ? "Create an account" : "Sign in";

  return (
    <Card lang="en" className="mx-auto max-w-md space-y-5 p-5 sm:p-7">
      <h1 className="font-display text-3xl font-extrabold">{title}</h1>
      {enabled ? (
        <>
          <form action={action} className="space-y-4">
            <label className="block text-sm font-semibold">
              Username
              <input className={inputClass} name="username" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_\\-]{3,24}" autoComplete="username" autoCapitalize="none" spellCheck={false} aria-describedby={signup ? "username-hint" : undefined} />
            </label>
            {signup ? <p id="username-hint" className="-mt-2 text-sm text-ink-soft">3–24 letters, numbers, underscores or hyphens.</p> : null}
            <label className="block text-sm font-semibold">
              Password
              <input className={inputClass} name="password" type="password" required minLength={12} maxLength={128} autoComplete={signup ? "new-password" : "current-password"} aria-describedby={signup ? "password-hint" : undefined} />
            </label>
            {signup ? <p id="password-hint" className="-mt-2 text-sm text-ink-soft">Use at least 12 characters.</p> : null}
            {error ? <p role="alert" className="text-sm font-semibold text-signal">{error}</p> : null}
            <Button type="submit" className="w-full" disabled={pending}>{pending ? "Please wait…" : title}</Button>
          </form>
          <Link className="block text-sm font-semibold text-metro underline-offset-4 hover:underline" href={signup ? "/login" : "/signup"}>
            {signup ? "Already have an account? Sign in" : "Create an account"}
          </Link>
        </>
      ) : <p className="text-sm text-ink-soft">Accounts are unavailable on this deployment.</p>}
      <Link href="/" className="block text-sm font-semibold text-metro underline-offset-4 hover:underline">Continue as a guest</Link>
    </Card>
  );
}
