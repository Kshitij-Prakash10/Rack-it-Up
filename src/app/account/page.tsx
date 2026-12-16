import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Button, ButtonLink, Card } from "@/components/ui";
import { accountDatabase, accountsEnabled, findAccountForSession, sessionCookie } from "@/lib/accounts/store";
import { signOut } from "./actions";

export const metadata = { title: "Account" };

export default async function AccountPage() {
  const token = (await cookies()).get(sessionCookie.name)?.value;
  if (!token || !accountsEnabled()) redirect("/login");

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
    </Card>
  );
}
