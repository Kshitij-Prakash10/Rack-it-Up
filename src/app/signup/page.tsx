import { AccountForm } from "@/components/account/AccountForm";
import { accountsEnabled } from "@/lib/accounts/store";

export const metadata = { title: "Sign up" };
export const dynamic = "force-dynamic";

export default function SignupPage() {
  return <AccountForm mode="signup" enabled={accountsEnabled()} />;
}
