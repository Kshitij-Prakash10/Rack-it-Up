"use client";

import Link from "next/link";
import { useActionState, useId, useState } from "react";
import { submitAccount } from "@/app/account/actions";
import { Button, Card } from "@/components/ui";
import { useI18n } from "@/i18n/client";

const inputClass =
  "mt-1.5 block w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink-soft/70 focus-visible:outline-2 focus-visible:outline-metro";

function GoogleG() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className="h-5 w-5 shrink-0">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** "Continue with Google". A plain link: the route handler starts the OAuth flow (never prefetched). */
export function GoogleButton({ enabled, next = "/dashboard" }: { enabled: boolean; next?: string }) {
  const { t } = useI18n();
  if (!enabled) {
    return (
      <div className="space-y-1.5">
        <span aria-disabled className="flex w-full cursor-not-allowed items-center justify-center gap-3 rounded-xl border border-line bg-paper px-5 py-3 text-sm font-semibold text-ink-soft opacity-65">
          <GoogleG /> {t.auth.google}
        </span>
        <p className="text-center text-xs text-ink-soft">{t.auth.googleOff}</p>
      </div>
    );
  }
  return (
    <a
      href={`/api/auth/google?next=${encodeURIComponent(next)}`}
      className="press flex w-full items-center justify-center gap-3 rounded-xl border-2 border-ink bg-white px-5 py-3 text-sm font-bold text-[#1f1f1f] shadow-sm transition hover:bg-[#f7f7f7]"
    >
      <GoogleG /> {t.auth.google}
    </a>
  );
}

export function Divider({ label }: { label?: string }) {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">
      <span className="h-px flex-1 bg-line" /> {label ?? t.auth.or} <span className="h-px flex-1 bg-line" />
    </div>
  );
}

/** Username + password form for sign-in or registration. */
export function AuthForm({ mode, enabled }: { mode: "login" | "signup"; enabled: boolean }) {
  const [error, action, pending] = useActionState(submitAccount.bind(null, mode), "");
  const [show, setShow] = useState(false);
  const id = useId();
  const signup = mode === "signup";
  const { t } = useI18n();
  const A = t.auth;
  if (!enabled) return <p className="rounded-xl border border-line bg-paper p-3.5 text-sm text-ink-soft">{A.usernameOff}</p>;
  return (
    <form action={action} className="space-y-4" noValidate={false}>
      <div>
        <label htmlFor={`${id}-username`} className="block text-sm font-bold text-ink">
          {A.username}
        </label>
        <input
          id={`${id}-username`}
          className={inputClass}
          name="username"
          required
          minLength={3}
          maxLength={24}
          pattern="[A-Za-z0-9_\-]{3,24}"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={signup ? `${id}-username-hint` : undefined}
        />
        {signup ? <p id={`${id}-username-hint`} className="mt-1.5 text-xs text-ink-soft">{A.usernameHint}</p> : null}
      </div>

      <div>
        <label htmlFor={`${id}-password`} className="block text-sm font-bold text-ink">
          {A.password}
        </label>
        <div className="relative">
          <input
            id={`${id}-password`}
            className={`${inputClass} pr-20`}
            name="password"
            type={show ? "text" : "password"}
            required
            minLength={12}
            maxLength={128}
            autoComplete={signup ? "new-password" : "current-password"}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={signup ? `${id}-password-hint` : undefined}
          />
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2.5 py-1 text-xs font-bold text-metro hover:bg-metro-soft"
            aria-pressed={show}
            aria-label={`${show ? A.hide : A.show} ${A.password}`}
          >
            {show ? A.hide : A.show}
          </button>
        </div>
        {signup ? <p id={`${id}-password-hint`} className="mt-1.5 text-xs text-ink-soft">{A.passwordHint}</p> : null}
      </div>

      {error ? (
        <p role="alert" className="sj-shake rounded-xl border border-signal/30 bg-signal-soft px-3.5 py-2.5 text-sm font-semibold text-signal">
          {error}
        </p>
      ) : null}

      <Button type="submit" className="w-full rounded-xl" disabled={pending} aria-busy={pending}>
        {pending ? A.wait : signup ? A.create : A.signIn}
      </Button>
    </form>
  );
}

export function AccountForm({ mode, enabled, google, error }: { mode: "login" | "signup"; enabled: boolean; google: boolean; error?: string }) {
  const signup = mode === "signup";
  const { t } = useI18n();
  const A = t.auth;
  const message = error ? A.errors[error] : undefined;
  return (
    <Card className="sj-rise mx-auto max-w-md space-y-5 rounded-[20px] p-6 sm:p-7">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-extrabold leading-tight">{signup ? A.createTitle : A.welcome}</h1>
        <p className="text-sm text-ink-soft">{signup ? A.createSub : A.signInSub}</p>
      </div>
      {message ? (
        <p role="alert" className="rounded-xl border border-signal/30 bg-signal-soft px-3.5 py-2.5 text-sm font-semibold text-signal">
          {message}
        </p>
      ) : null}
      <GoogleButton enabled={google} />
      <Divider />
      <AuthForm mode={mode} enabled={enabled} />
      <div className="space-y-2 border-t border-line pt-4 text-sm">
        <Link className="block font-bold text-metro underline-offset-4 hover:underline" href={signup ? "/login" : "/signup"}>
          {signup ? A.haveAccount : A.newHere}
        </Link>
        <Link href="/explore" className="block font-semibold text-ink-soft underline-offset-4 hover:text-ink hover:underline">
          {A.guest}
        </Link>
      </div>
    </Card>
  );
}
