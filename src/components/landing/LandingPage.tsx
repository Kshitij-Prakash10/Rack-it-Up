import { SessionSync } from "../site/SessionSync";
import { Landing, type ScoredPreviewOption } from "./Landing";
import { atlasStats, getAtlas } from "@/features/explore";
import { compareLeg } from "@/features/transport";
import { getTheme } from "@/i18n/server";
import { googleEnabled } from "@/lib/accounts/google";
import { currentUser } from "@/lib/accounts/session";
import { accountsEnabled } from "@/lib/accounts/store";
import { City } from "@/lib/schemas";

const PREVIEW_REQ = {
  city: "bengaluru",
  fromLandmarkId: "mg_road",
  toLandmarkId: "indiranagar",
  from: null,
  to: null,
  departAt: "21:40",
  preference: "balanced",
  safety: "standard",
  partySize: 1,
  rainCheck: true,
} as const;

const PREVIEW_HREF = `/move?city=${PREVIEW_REQ.city}&from=${PREVIEW_REQ.fromLandmarkId}&to=${PREVIEW_REQ.toLandmarkId}&at=${PREVIEW_REQ.departAt}`;

async function loadScoredPreview(): Promise<ScoredPreviewOption[]> {
  try {
    const res = await compareLeg(PREVIEW_REQ, { network: false });
    return res.options
      .filter((o) => !o.excluded)
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 3)
      .map((o, i) => ({
        id: o.id,
        mode: o.modes[0] ?? "metro",
        label: o.label,
        costMinInr: o.costMinInr,
        costMaxInr: o.costMaxInr,
        costEstimated: o.costEstimated,
        minutes: o.minutes,
        co2g: o.co2g,
        winner: i === 0,
        note: i === 0 ? res.reason : o.costEstimated ? "~₹ est." : "Official tariff",
      }));
  } catch {
    return [];
  }
}

/** Server side of the landing page: loads real-scored preview, dynamic coverage stats, and auth options. */
export async function LandingPage() {
  const [user, theme, preview] = await Promise.all([currentUser(), getTheme(), loadScoredPreview()]);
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
        preview={preview}
        previewHref={PREVIEW_HREF}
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
