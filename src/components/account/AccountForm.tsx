"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitAccount } from "@/app/account/actions";
import { Button, ButtonLink, Card } from "@/components/ui";
import { useI18n } from "@/i18n/client";
import { ACCOUNT_COPY } from "./copy";
import { PREFS_COPY } from "./preferences/copy";

const inputClass = "mt-1 block w-full rounded-xl border border-line bg-paper px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-metro";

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

/** "Continue with Google": a plain link, so the route handler starts the OAuth flow (never prefetched). */
function GoogleButton({ label }: { label: string }) {
  return (
    <a
      href="/api/auth/google?next=%2Faccount"
      className="flex w-full items-center justify-center gap-3 rounded-full border-2 border-ink bg-white px-5 py-3 font-bold text-[#1f1f1f] shadow-[3px_3px_0_0_var(--color-ink)] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0_0_var(--color-ink)] focus-visible:outline-2 focus-visible:outline-metro"
    >
      <GoogleG /> {label}
    </a>
  );
}

function Shell({ embedded, children }: { embedded: boolean; children: React.ReactNode }) {
  if (embedded) return <div className="w-full space-y-5">{children}</div>;
  return <Card className="mx-auto w-full max-w-md space-y-5 p-5 sm:p-7">{children}</Card>;
}

/** `embedded`: shown inside the front page's Sign up / Log in tabs, so the tabs replace the title and the switch link. */
export function AccountForm({ mode, enabled, google = false, notice, embedded = false }: { mode: "login" | "signup"; enabled: boolean; google?: boolean; notice?: string; embedded?: boolean }) {
  const [error, action, pending] = useActionState(submitAccount.bind(null, mode), null);
  const { locale, t } = useI18n();
  const message = notice ? t.auth.errors[notice] : undefined;
  const c = ACCOUNT_COPY[locale];
  const p = PREFS_COPY[locale];
  const signup = mode === "signup";
  const title = signup ? p.signUp : p.signIn;

  return (
    <Shell embedded={embedded}>
      {embedded ? (
        <div>
          <h2 className="font-display text-2xl font-extrabold">{signup ? t.landing.createFree : t.landing.welcome}</h2>
          <p className="mt-1 text-sm text-ink-soft">{signup ? t.landing.signupSub : t.landing.loginSub}</p>
        </div>
      ) : (
        <h1 className="font-display text-3xl font-extrabold">{title}</h1>
      )}
      {message ? <p role="alert" className="rounded-xl border border-signal/30 bg-signal-soft p-3 text-sm font-semibold">{message}</p> : null}
      {enabled && google ? (
        <>
          <GoogleButton label={t.auth.google} />
          <div className="flex items-center gap-3 text-sm text-ink-soft" aria-hidden>
            <span className="h-px flex-1 bg-line" />
            {c.or}
            <span className="h-px flex-1 bg-line" />
          </div>
        </>
      ) : null}
      {enabled ? (
        <>
          <form action={action} className="space-y-4">
            <label className="block text-sm font-semibold">
              {c.username}
              <input className={inputClass} name="username" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_\-]{3,24}" title={c.usernameHint} autoComplete="username" autoCapitalize="none" spellCheck={false} aria-describedby={signup ? "username-hint" : undefined} />
            </label>
            {signup ? <p id="username-hint" className="-mt-2 text-sm text-ink-soft">{c.usernameHint}</p> : null}
            <label className="block text-sm font-semibold">
              {c.password}
              <input className={inputClass} name="password" type="password" required minLength={12} maxLength={128} autoComplete={signup ? "new-password" : "current-password"} aria-describedby={signup ? "password-hint" : undefined} />
            </label>
            {signup ? <p id="password-hint" className="-mt-2 text-sm text-ink-soft">{c.passwordHint}</p> : null}
            {error ? <p role="alert" className="text-sm font-semibold text-signal">{error === "disabled" ? p.accountsOff : c.errors[error]}</p> : null}
            <Button type="submit" className="w-full" disabled={pending}>{pending ? c.wait : title}</Button>
          </form>
          {embedded ? null : (
            <Link className="block text-sm font-semibold text-metro underline-offset-4 hover:underline" href={signup ? "/" : "/signup"}>
              {signup ? c.haveAccount : p.signUp}
            </Link>
          )}
          <div className="flex items-center gap-3 text-sm text-ink-soft" aria-hidden>
            <span className="h-px flex-1 bg-line" />
            {c.or}
            <span className="h-px flex-1 bg-line" />
          </div>
        </>
      ) : <p className="text-sm text-ink-soft">{p.accountsOff}</p>}
      <div>
        <ButtonLink href="/home" className="w-full">{c.guest}</ButtonLink>
        <p className="mt-2 text-center text-sm text-ink-soft">{c.guestNote}</p>
      </div>
    </Shell>
  );
}
