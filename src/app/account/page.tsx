import { redirect } from "next/navigation";
import { Button, ButtonLink, Card } from "@/components/ui";
import { pickDefaultLeg, type Leg } from "@/components/account/preferences/storage";
import { TravelPreferences } from "@/components/account/preferences/TravelPreferences";
import { SessionSync } from "@/components/site/SessionSync";
import { currentUser } from "@/lib/accounts/session";
import { signOut } from "./actions";
import { getMessages } from "@/i18n/server";
import { City } from "@/lib/schemas";
import { getLandmarks } from "@/lib/seed/load";

export async function generateMetadata() {
  return { title: (await getMessages()).t.titles.account };
}
export const dynamic = "force-dynamic";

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
  const user = await currentUser();
  if (!user) redirect("/login");
  const name = user.displayName ?? user.username;
  const A = (await getMessages()).t.account;

  return (
    <Card className="sj-rise mx-auto max-w-xl space-y-6 overflow-hidden rounded-[20px] p-0">
      <SessionSync username={user.username} />
      <div className="relative bg-gradient-to-br from-[#0e0b22] via-[#211548] to-[#0f383a] p-6 text-on-night sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-14 h-48 w-48 rounded-full bg-[#5324c4]/30 blur-3xl" />
        <div className="relative flex items-center gap-4">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-[20px] bg-auto font-display text-2xl font-extrabold text-on-auto">
            {name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h1 className="truncate font-display text-3xl font-extrabold">{name}</h1>
            <p className="text-sm text-white/80">{user.provider === "google" ? A.google : A.username}</p>
          </div>
        </div>
      </div>
      <dl className="grid gap-3 px-6 sm:grid-cols-2 sm:px-8">
        <div className="rounded-xl bg-paper p-3.5">
          <dt className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">{A.usernameLabel}</dt>
          <dd className="mt-0.5 truncate font-semibold">{user.username}</dd>
        </div>
        <div className="rounded-xl bg-paper p-3.5">
          <dt className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">{A.email}</dt>
          <dd className="mt-0.5 truncate font-semibold">{user.email ?? "—"}</dd>
        </div>
        <div className="rounded-xl bg-paper p-3.5 sm:col-span-2">
          <dt className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">{A.synced}</dt>
          <dd className="mt-0.5 text-sm text-ink-soft">{A.syncedBody}</dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-2 px-6 sm:px-8">
        <ButtonLink href="/dashboard" variant="primary">{A.dashboard}</ButtonLink>
        <ButtonLink href="/plan">{A.plan}</ButtonLink>
        <form action={signOut}><Button type="submit" variant="danger">{A.signOut}</Button></form>
      </div>
      <div className="px-6 pb-6 sm:px-8 sm:pb-8">
        <TravelPreferences legs={defaultLegs()} />
      </div>
    </Card>
  );
}
