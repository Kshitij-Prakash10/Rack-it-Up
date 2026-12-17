"use client";

import { useI18n } from "@/i18n/client";
import { cityName } from "@/i18n/names";
import { cityLabel } from "@/lib/seed/cities";
import { formatInr } from "../../format";
import { buttonClass } from "../../ui";
import { SAVED_COPY } from "./copy";
import { useTrips } from "./useTrips";

/** The request a saved trip was planned from, in the traveller's own words. */
const requestOf = (hash: string) => new URLSearchParams(hash).get("q") ?? "";

export function SavedTrips({ guest }: { guest: boolean }) {
  const { t, locale } = useI18n();
  const c = SAVED_COPY[locale];
  const [trips, setTrips] = useTrips();
  return (
    <section aria-labelledby="saved-trips" className="border-t border-line pt-5">
      <h2 id="saved-trips" className="font-display text-xl font-extrabold">{c.title}</h2>
      {trips.length === 0 ? <p className="mt-2 text-sm text-ink-soft">{c.empty}</p> : (
        <>
          <ul className="mt-3 space-y-2">
            {trips.map((trip) => {
              const name = t.plan.heading(trip.days, cityName(t, trip.city, cityLabel(trip.city)));
              return (
                <li key={trip.hash} className="flex items-center gap-3 rounded-2xl border border-line bg-paper p-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold leading-tight">{name}</p>
                    <p className="truncate text-sm text-ink-soft">~{formatInr(trip.totalInr)} · {requestOf(trip.hash)}</p>
                  </div>
                  {/* A full page load: /plan reads the trip from the # part as it starts. */}
                  <a href={`/plan#${trip.hash}`} className={buttonClass("secondary", "sm")}>{c.open}</a>
                  <button type="button" aria-label={c.remove(name)} title={c.remove(name)} onClick={() => setTrips((list) => list.filter((x) => x.hash !== trip.hash))} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-xl text-ink-soft hover:bg-signal-soft hover:text-signal">×</button>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-ink-soft">{c.note}</p>
          {guest ? <p className="mt-1 text-xs text-ink-soft">{c.guestNote}</p> : null}
        </>
      )}
    </section>
  );
}
