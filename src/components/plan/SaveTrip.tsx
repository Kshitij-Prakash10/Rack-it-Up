"use client";

import type { Itinerary } from "@/lib/schemas";
import { useStored } from "../explore/useStored";
import { isTripList, type Trip } from "../site/SessionProvider";
import { useI18n } from "@/i18n/client";

const NONE: Trip[] = [];

/** Bookmark the plan on screen (query + summary). Synced to the account when signed in; shown on the dashboard. */
export function SaveTrip({ query, itinerary, label }: { query: string; itinerary: Itinerary; label?: string }) {
  const [trips, setTrips] = useStored<Trip[]>("sj_trips", NONE, isTripList);
  const { t } = useI18n();
  const q = query.trim();
  const saved = trips.find((t) => t.q === q);
  if (!q) return null;
  return (
    <button
      type="button"
      aria-pressed={Boolean(saved)}
      onClick={() =>
        setTrips(
          saved
            ? trips.filter((t) => t.id !== saved.id)
            : [
                { id: `trip-${Date.now().toString(36)}`, q: q.slice(0, 500), city: itinerary.city, days: itinerary.days, totalInr: itinerary.totals.totalInr, budgetInr: itinerary.budgetInr, savedAt: Date.now() },
                ...trips,
              ].slice(0, 20),
        )
      }
      className={`press rounded-full border-2 px-3 py-1 text-xs font-extrabold transition ${saved ? "border-leaf bg-leaf-soft text-leaf" : "border-ink bg-auto text-on-auto shadow-[2px_2px_0_0_var(--color-ink)]"}`}
    >
      {saved ? t.ui.saved : label ?? t.ui.save}
    </button>
  );
}
