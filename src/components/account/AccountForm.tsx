"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitAccount } from "@/app/account/actions";
import { Button, ButtonLink, Card } from "@/components/ui";
import { useI18n } from "@/i18n/client";
import { ACCOUNT_COPY } from "./copy";
import { PREFS_COPY } from "./preferences/copy";

const inputClass = "mt-1 block w-full rounded-xl border border-line bg-paper px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-metro";

export function AccountForm({ mode, enabled }: { mode: "login" | "signup"; enabled: boolean }) {
  const [error, action, pending] = useActionState(submitAccount.bind(null, mode), null);
  const { locale } = useI18n();
  const c = ACCOUNT_COPY[locale];
  const p = PREFS_COPY[locale];
  const signup = mode === "signup";
  const title = signup ? p.signUp : p.signIn;

  return (
    <Card className="mx-auto w-full max-w-md space-y-5 p-5 sm:p-7">
      <h1 className="font-display text-3xl font-extrabold">{title}</h1>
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
          <Link className="block text-sm font-semibold text-metro underline-offset-4 hover:underline" href={signup ? "/" : "/signup"}>
            {signup ? c.haveAccount : p.signUp}
          </Link>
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
    </Card>
  );
}
