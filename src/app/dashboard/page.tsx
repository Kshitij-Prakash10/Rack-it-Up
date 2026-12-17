import { getMessages } from "@/i18n/server";
import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { SessionSync } from "@/components/site/SessionSync";
import { getAtlas } from "@/features/explore";
import { localizeStates } from "@/i18n/atlas/localize";
import { currentMonthIST } from "@/features/explore/seasons";
import { currentUser } from "@/lib/accounts/session";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.titles.dashboard };
}
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [user, { locale }] = await Promise.all([currentUser(), getMessages()]);
  const now = new Date();
  return (
    <>
      <SessionSync username={user?.username ?? null} />
      <Dashboard
        states={localizeStates(getAtlas().states, locale)}
        month={currentMonthIST(now)}
        dayOfYear={Math.floor((now.getTime() + 330 * 60_000) / 86_400_000)}
        name={user ? (user.displayName ?? user.username) : null}
      />
    </>
  );
}
