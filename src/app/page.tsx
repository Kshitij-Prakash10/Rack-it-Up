import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";

export const metadata: Metadata = {
  // absolute: skip the layout's " · SmartJourney AI" suffix, the name is already in this title.
  title: { absolute: "SmartJourney AI — Plan, move and explore India smarter" },
  description:
    "SmartJourney AI plans trips from one sentence, referees metro, bus, auto and cab on price, time, safety and CO₂, splits fares, and lets you explore all 36 Indian states and UTs.",
};
export const dynamic = "force-dynamic";

/** What the link opens: the landing page with sign-up, log-in, Google and guest options. The app's home is /home. */
export default function Page() {
  return <LandingPage />;
}
