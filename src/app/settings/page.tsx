import type { Metadata } from "next";
import { Settings } from "@/components/tools/Settings";
import { SessionSync } from "@/components/site/SessionSync";
import { getTheme, getMessages } from "@/i18n/server";
import { demoMode, providerSummary } from "@/lib/ai/providers";
import { googleEnabled } from "@/lib/accounts/google";
import { currentUser } from "@/lib/accounts/session";
import { accountsEnabled } from "@/lib/accounts/store";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.titles.settings };
}
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [user, theme] = await Promise.all([currentUser(), getTheme()]);
  return (
    <>
      <SessionSync username={user?.username ?? null} />
      <Settings
        theme={theme}
        user={user ? { name: user.displayName ?? user.username, provider: user.provider } : null}
        features={{ accounts: accountsEnabled(), google: googleEnabled(), ai: providerSummary().provider, demo: demoMode() }}
      />
    </>
  );
}
