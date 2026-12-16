import { AccountForm } from "@/components/account/AccountForm";
import { firstParam } from "@/components/format";
import { googleEnabled } from "@/lib/accounts/google";
import { accountsEnabled } from "@/lib/accounts/store";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage(props: PageProps<"/login">) {
  const error = firstParam((await props.searchParams).error);
  return <AccountForm mode="login" enabled={accountsEnabled()} google={googleEnabled()} error={error} />;
}
