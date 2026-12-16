import { redirect } from "next/navigation";
import { Button, ButtonLink, Card } from "@/components/ui";
import { SessionSync } from "@/components/site/SessionSync";
import { currentUser } from "@/lib/accounts/session";
import { signOut } from "./actions";

export const metadata = { title: "Account" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const name = user.displayName ?? user.username;

  return (
    <Card lang="en" className="sj-rise mx-auto max-w-lg space-y-6 overflow-hidden p-0">
      <SessionSync signedIn />
      <div className="relative bg-night p-6 text-on-night sm:p-8">
        <div aria-hidden className="sj-blob -right-10 -top-16 h-56 w-56 bg-[#e0569b]" />
        <div className="relative flex items-center gap-4">
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-metro to-[#e0569b] font-display text-2xl font-extrabold text-white">
            {name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h1 className="truncate font-display text-3xl font-extrabold">{name}</h1>
            <p className="text-sm opacity-80">{user.provider === "google" ? "Signed in with Google" : "Username account"}</p>
          </div>
        </div>
      </div>
      <dl className="grid gap-3 px-6 sm:grid-cols-2 sm:px-8">
        <div className="rounded-2xl bg-paper p-3">
          <dt className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">Username</dt>
          <dd className="truncate font-semibold">{user.username}</dd>
        </div>
        <div className="rounded-2xl bg-paper p-3">
          <dt className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">Email</dt>
          <dd className="truncate font-semibold">{user.email ?? "—"}</dd>
        </div>
        <div className="rounded-2xl bg-paper p-3 sm:col-span-2">
          <dt className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">Synced to this account</dt>
          <dd className="text-sm">Bucket list, travel passport, packing list, quiz best score and home city.</dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-3 px-6 pb-6 sm:px-8 sm:pb-8">
        <ButtonLink href="/dashboard" variant="primary">Open my dashboard</ButtonLink>
        <ButtonLink href="/plan">Plan a trip</ButtonLink>
        <form action={signOut}><Button type="submit" variant="danger">Sign out</Button></form>
      </div>
    </Card>
  );
}
