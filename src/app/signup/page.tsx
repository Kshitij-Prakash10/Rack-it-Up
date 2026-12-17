import type { Metadata } from "next";
import { getMessages } from "@/i18n/server";
import { AccountForm } from "@/components/account/AccountForm";
import { firstParam } from "@/components/format";
import { googleEnabled } from "@/lib/accounts/google";
import { accountsEnabled } from "@/lib/accounts/store";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.titles.signup };
}
export const dynamic = "force-dynamic";

export default async function SignupPage(props: PageProps<"/signup">) {
  const error = firstParam((await props.searchParams).error);
  return <AccountForm mode="signup" enabled={accountsEnabled()} google={googleEnabled()} error={error} />;
}
