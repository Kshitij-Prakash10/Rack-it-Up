import { AccountForm } from "@/components/account/AccountForm";
import { accountsEnabled } from "@/lib/accounts/store";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default function LoginPage() {
  return <AccountForm mode="login" enabled={accountsEnabled()} />;
}
