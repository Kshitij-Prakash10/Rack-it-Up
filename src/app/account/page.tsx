import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Button, ButtonLink, Card } from "@/components/ui";
import { PREFS_COPY } from "@/components/account/preferences/copy";
import { pickDefaultLeg, type Leg } from "@/components/account/preferences/storage";
import { TravelPreferences } from "@/components/account/preferences/TravelPreferences";
import { getMessages } from "@/i18n/server";
import { accountDatabase, accountsEnabled, findAccountForSession, sessionCookie } from "@/lib/accounts/store";
import { City } from "@/lib/schemas";
import { getLandmarks } from "@/lib/seed/load";
import { signOut } from "./actions";

export const metadata = { title: "Account" };

/** The leg Move picks for each city, so "Compare rides with these defaults" opens a matching from/to pair. */
function defaultLegs(): Partial<Record<City, Leg>> {
  const legs: Partial<Record<City, Leg>> = {};
  for (const city of City.options) {
    const leg = pickDefaultLeg(getLandmarks(city));
    if (leg) legs[city] = leg;
  }
  return legs;
}

export default async function AccountPage() {
  const token = (await cookies()).get(sessionCookie.name)?.value;
  const enabled = accountsEnabled();
  const legs = defaultLegs();

  // Guests (or deployments without accounts) get an explanation and the on-device preferences, not a dead end.
  if (!token || !enabled) {
    const { locale } = await getMessages();
    const c = PREFS_COPY[locale];
    return (
      <Card lang={locale} className="mx-auto max-w-md space-y-5 p-5 sm:p-7">
        <h1 className="font-display text-3xl font-extrabold">{c.guestTitle}</h1>
        <p className="text-ink-soft">{c.guestBody}</p>
        {enabled ? null : <p className="text-sm text-ink-soft">{c.accountsOff}</p>}
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/plan" variant="primary">{c.planTrip}</ButtonLink>
          {enabled ? (
            <>
              <ButtonLink href="/login" variant="secondary">{c.signIn}</ButtonLink>
              <ButtonLink href="/signup" variant="secondary">{c.signUp}</ButtonLink>
            </>
          ) : null}
        </div>
        <TravelPreferences legs={legs} />
      </Card>
    );
  }

  let account;
  try {
    account = await findAccountForSession(await accountDatabase(), token);
  } catch {
    return <p role="alert" className="mx-auto max-w-md p-5 text-signal">Accounts are temporarily unavailable. Please try again.</p>;
  }
  if (!account) redirect("/login");

  return (
    <Card lang="en" className="mx-auto max-w-md space-y-5 p-5 sm:p-7">
      <h1 className="font-display text-3xl font-extrabold">Your account</h1>
      <p>Signed in as <strong>{account.username}</strong></p>
      <p className="text-sm text-ink-soft">Saving trips is not available yet. Everything works as a guest too.</p>
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/plan" variant="primary">Plan a trip</ButtonLink>
        <form action={signOut}><Button type="submit" variant="secondary">Sign out</Button></form>
      </div>
      <TravelPreferences legs={legs} />
    </Card>
  );
}
