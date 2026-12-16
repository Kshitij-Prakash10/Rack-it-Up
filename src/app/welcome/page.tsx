import type { Metadata } from "next";
import { Landing } from "@/components/landing/Landing";
import { atlasStats, getAtlas } from "@/features/explore";
import { LOCALE_NAMES, LOCALES } from "@/i18n/config";
import { MESSAGES } from "@/i18n/messages";
import { getTheme } from "@/i18n/server";
import { googleEnabled } from "@/lib/accounts/google";
import { currentUser } from "@/lib/accounts/session";
import { accountsEnabled } from "@/lib/accounts/store";
import { City } from "@/lib/schemas";

export const metadata: Metadata = {
  // absolute: skip the layout's " · SmartJourney AI" suffix, the name is already in this title.
  title: { absolute: "SmartJourney AI — Plan, move and explore India smarter" },
  description:
    "SmartJourney AI plans trips from one sentence, referees metro, bus, auto and cab on price, time, safety and CO₂, splits fares, and lets you explore all 36 Indian states and UTs.",
};
export const dynamic = "force-dynamic";

export default async function WelcomePage() {
  const [user, theme] = await Promise.all([currentUser(), getTheme()]);
  const { states } = getAtlas();
  const s = atlasStats(states);
  return (
    <Landing
      theme={theme}
      accounts={accountsEnabled()}
      google={googleEnabled()}
      user={user ? { name: user.displayName ?? user.username } : null}
      stats={{ states: s.states, uts: s.uts, places: s.cities, live: City.options.length }}
      headlines={LOCALES.map((l) => ({ locale: l, name: LOCALE_NAMES[l], text: MESSAGES[l].home.title }))}
      tiles={states.map((x) => ({ id: x.id, code: x.code, name: x.name, region: x.region, row: x.grid.row, col: x.grid.col, ut: x.type === "ut", live: x.cities.some((c) => c.live) }))}
    />
  );
}
