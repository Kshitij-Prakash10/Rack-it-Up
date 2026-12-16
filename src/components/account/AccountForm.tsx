"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { submitAccount } from "@/app/account/actions";
import { Button, Card } from "@/components/ui";

const inputClass = "mt-1 block w-full rounded-xl border border-line bg-paper px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-metro";

export const AUTH_ERRORS: Record<string, string> = {
  google_unavailable: "Google sign-in isn't set up on this deployment yet. Use a username and password, or continue as a guest.",
  google_cancelled: "Google sign-in was cancelled.",
  google_expired: "That sign-in attempt expired. Please try again.",
  google_failed: "Google sign-in didn't work this time. Please try again.",
  rate_limited: "Too many attempts. Try again in a few minutes.",
};

function GoogleG() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className="h-5 w-5">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** "Continue with Google". A plain link: the route handler starts the OAuth flow (never prefetched). */
export function GoogleButton({ enabled, next = "/dashboard" }: { enabled: boolean; next?: string }) {
  if (!enabled) {
    return (
      <div className="space-y-1">
        <span aria-disabled className="flex w-full cursor-not-allowed items-center justify-center gap-3 rounded-full border border-line bg-card px-5 py-3 font-semibold text-ink-soft opacity-60">
          <GoogleG /> Continue with Google
        </span>
        <p className="text-center text-xs text-ink-soft">Google sign-in isn&apos;t set up on this deployment yet.</p>
      </div>
    );
  }
  return (
    <a
      href={`/api/auth/google?next=${encodeURIComponent(next)}`}
      className="press flex w-full items-center justify-center gap-3 rounded-full border-2 border-ink bg-white px-5 py-3 font-bold text-[#1f1f1f] shadow-[3px_3px_0_0_var(--color-ink)] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0_0_var(--color-ink)]"
    >
      <GoogleG /> Continue with Google
    </a>
  );
}

export function Divider({ label = "or" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">
      <span className="h-px flex-1 bg-line" /> {label} <span className="h-px flex-1 bg-line" />
    </div>
  );
}

/** Username + password form for sign-in or registration. */
export function AuthForm({ mode, enabled }: { mode: "login" | "signup"; enabled: boolean }) {
  const [error, action, pending] = useActionState(submitAccount.bind(null, mode), "");
  const [show, setShow] = useState(false);
  const signup = mode === "signup";
  if (!enabled) return <p className="rounded-xl bg-paper p-3 text-sm text-ink-soft">Username accounts are unavailable on this deployment.</p>;
  return (
    <form action={action} className="space-y-4">
      <label className="block text-sm font-semibold">
        Username
        <input className={inputClass} name="username" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_\-]{3,24}" autoComplete="username" autoCapitalize="none" spellCheck={false} aria-describedby={signup ? `${mode}-username-hint` : undefined} />
      </label>
      {signup ? <p id={`${mode}-username-hint`} className="-mt-2 text-sm text-ink-soft">3–24 letters, numbers, underscores or hyphens.</p> : null}
      <label className="block text-sm font-semibold">
        Password
        <span className="relative block">
          <input className={`${inputClass} pr-16`} name="password" type={show ? "text" : "password"} required minLength={12} maxLength={128} autoComplete={signup ? "new-password" : "current-password"} aria-describedby={signup ? `${mode}-password-hint` : undefined} />
          <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-bold text-metro hover:bg-metro-soft" aria-pressed={show}>
            {show ? "Hide" : "Show"}
          </button>
        </span>
      </label>
      {signup ? <p id={`${mode}-password-hint`} className="-mt-2 text-sm text-ink-soft">Use at least 12 characters.</p> : null}
      {error ? <p role="alert" className="sj-shake text-sm font-semibold text-signal">{error}</p> : null}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Please wait…" : signup ? "Create account" : "Sign in"}</Button>
    </form>
  );
}

export function AccountForm({ mode, enabled, google, error }: { mode: "login" | "signup"; enabled: boolean; google: boolean; error?: string }) {
  const signup = mode === "signup";
  const message = error ? AUTH_ERRORS[error] : undefined;
  return (
    <Card lang="en" className="sj-rise mx-auto max-w-md space-y-5 p-5 sm:p-7">
      <div>
        <h1 className="font-display text-3xl font-extrabold">{signup ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-1 text-sm text-ink-soft">{signup ? "Save your bucket list, passport stamps and packing lists across devices." : "Sign in to sync your trips across devices."}</p>
      </div>
      {message ? <p role="alert" className="rounded-xl border border-signal/30 bg-signal-soft p-3 text-sm font-semibold">{message}</p> : null}
      <GoogleButton enabled={google} />
      <Divider />
      <AuthForm mode={mode} enabled={enabled} />
      <Link className="block text-sm font-semibold text-metro underline-offset-4 hover:underline" href={signup ? "/login" : "/signup"}>
        {signup ? "Already have an account? Sign in" : "New here? Create an account"}
      </Link>
      <Link href="/explore" className="block text-sm font-semibold text-ink-soft underline-offset-4 hover:underline">Continue as a guest →</Link>
    </Card>
  );
}
