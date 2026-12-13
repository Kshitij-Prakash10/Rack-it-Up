"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { buttonClass } from "@/components/ui/Button";

type AuthMode = "login" | "signup" | "forgot" | "reset";

const titles: Record<AuthMode, string> = {
  login: "Welcome back",
  signup: "Create your account",
  forgot: "Reset your password",
  reset: "Choose a new password",
};

const descriptions: Record<AuthMode, string> = {
  login: "Sign in to keep your trip plans in one place.",
  signup: "Save private itineraries and come back to them on any device.",
  forgot: "We will send a reset link if this address has an account.",
  reset: "Choose a new password for your account.",
};

export function AuthPanel({ mode, nextPath = "/saved", initialError = null }: { mode: AuthMode; nextPath?: string; initialError?: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase is not configured. Add the two public settings from the setup guide, then restart the app.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
        router.replace(nextPath);
        router.refresh();
      } else if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin + "/auth/callback?next=/saved" },
        });
        if (authError) throw authError;
        if (data.session) {
          router.replace("/saved");
          router.refresh();
        } else {
          setMessage("Check your email for a confirmation link. You can sign in after confirming.");
        }
      } else if (mode === "forgot") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin + "/auth/callback?next=/reset-password",
        });
        if (authError) throw authError;
        setMessage("If an account uses this email, a password reset link is on its way.");
      } else {
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        setMessage("Your password has been updated. You can continue to your saved trips.");
        setPassword("");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not complete this request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const needsEmail = mode !== "reset";
  const needsPassword = mode === "login" || mode === "signup" || mode === "reset";
  const passwordLabel = mode === "reset" ? "New password" : "Password";

  return (
    <section className="mx-auto w-full max-w-md rounded-[24px] border border-line bg-card p-5 shadow-[0_18px_50px_rgba(30,21,55,0.10)] sm:p-7">
      <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-metro-soft px-3 py-1 text-xs font-bold uppercase tracking-wide text-metro">
        <span aria-hidden>✦</span> Your journeys, together
      </p>
      <h1 className="text-3xl font-extrabold">{titles[mode]}</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">{descriptions[mode]}</p>

      <form className="mt-6 space-y-4" onSubmit={(event) => void submit(event)}>
        {needsEmail ? (
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-ink">Email</span>
            <input
              autoComplete="email"
              type="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-line bg-paper px-3 py-3 text-ink outline-none transition focus:border-metro focus:ring-2 focus:ring-metro/20"
              placeholder="you@example.com"
            />
          </label>
        ) : null}
        {needsPassword ? (
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-ink">{passwordLabel}</span>
            <input
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              type="password"
              required
              minLength={mode === "login" ? undefined : 10}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-line bg-paper px-3 py-3 text-ink outline-none transition focus:border-metro focus:ring-2 focus:ring-metro/20"
              placeholder={mode === "login" ? "Your password" : "At least 10 characters"}
            />
          </label>
        ) : null}

        {error ? <p role="alert" className="rounded-xl bg-signal-soft px-3 py-2 text-sm text-signal">{error}</p> : null}
        {message ? <p role="status" className="rounded-xl bg-leaf-soft px-3 py-2 text-sm text-leaf">{message}</p> : null}

        <button type="submit" disabled={busy} className={buttonClass("primary", "lg", "w-full")}>
          {busy ? "Please wait…" : mode === "login" ? "Sign in" : mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Update password"}
        </button>
      </form>

      <div className="mt-5 flex flex-wrap justify-between gap-2 text-sm text-ink-soft">
        {mode === "login" ? (
          <>
            <Link className="font-semibold text-metro hover:underline" href="/signup">Create an account</Link>
            <Link className="font-semibold text-metro hover:underline" href="/forgot-password">Forgot password?</Link>
          </>
        ) : mode === "signup" ? (
          <Link className="font-semibold text-metro hover:underline" href="/login">Already have an account? Sign in</Link>
        ) : mode === "forgot" ? (
          <Link className="font-semibold text-metro hover:underline" href="/login">Back to sign in</Link>
        ) : (
          <Link className="font-semibold text-metro hover:underline" href="/saved">Continue to saved trips</Link>
        )}
      </div>
      <p className="mt-5 border-t border-line pt-4 text-xs leading-relaxed text-ink-soft">
        Supabase securely handles passwords and email confirmation. This app never stores your password.
      </p>
    </section>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setBusy(true);
    await supabase.auth.signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <button type="button" onClick={() => void signOut()} disabled={busy} className={buttonClass("secondary", "sm")}>
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
