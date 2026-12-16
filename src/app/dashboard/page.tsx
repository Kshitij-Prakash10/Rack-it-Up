import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { SessionSync } from "@/components/site/SessionSync";
import { getAtlas } from "@/features/explore";
import { currentMonthIST } from "@/features/explore/seasons";
import { currentUser } from "@/lib/accounts/session";

export const metadata: Metadata = { title: "My dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await currentUser();
  const now = new Date();
  return (
    <>
      <SessionSync signedIn={Boolean(user)} />
      <Dashboard
        states={getAtlas().states}
        month={currentMonthIST(now)}
        dayOfYear={Math.floor((now.getTime() + 330 * 60_000) / 86_400_000)}
        name={user ? (user.displayName ?? user.username) : null}
      />
    </>
  );
}
