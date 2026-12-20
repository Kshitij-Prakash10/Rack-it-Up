import { SessionSync } from "../site/SessionSync";
import { Landing } from "./Landing";
import { atlasStats, getAtlas } from "@/features/explore";
import { LOCALE_NAMES, LOCALES } from "@/i18n/config";
import { MESSAGES } from "@/i18n/messages";
import { getTheme } from "@/i18n/server";
import { googleEnabled } from "@/lib/accounts/google";
import { currentUser } from "@/lib/accounts/session";
import { accountsEnabled } from "@/lib/accounts/store";
import { City } from "@/lib/schemas";

/** Server side of the landing page: loads dynamic coverage stats, multilingual headlines, and sign-in options. */
export async function LandingPage() {
  const [user, theme] = await Promise.all([currentUser(), getTheme()]);
  const { states } = getAtlas();
  const s = atlasStats(states);
  return (
    <>
      <SessionSync username={user?.username ?? null} />
      <Landing
        theme={theme}
        accounts={accountsEnabled()}
        google={googleEnabled()}
        user={user ? { name: user.displayName ?? user.username } : null}
        stats={{ states: s.states, uts: s.uts, places: s.cities, live: City.options.length }}
        headlines={LOCALES.map((l) => ({ locale: l, name: LOCALE_NAMES[l], text: MESSAGES[l].home.title }))}
        tiles={states.map((x) => ({
          id: x.id,
          code: x.code,
          name: x.name,
          region: x.region,
          row: x.grid.row,
          col: x.grid.col,
          ut: x.type === "ut",
          live: x.cities.some((c) => c.live),
        }))}
      />
    </>
  );
}
