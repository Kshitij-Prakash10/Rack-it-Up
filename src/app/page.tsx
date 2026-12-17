import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  // absolute: skip the layout's " · SmartJourney AI" suffix, the name is already in this title.
  return { title: { absolute: t.titles.landing }, description: t.titles.landingDesc };
}
export const dynamic = "force-dynamic";

/** What the link opens: the landing page with sign-up, log-in, Google and guest options. The app's home is /home. */
export default function Page() {
  return <LandingPage />;
}
