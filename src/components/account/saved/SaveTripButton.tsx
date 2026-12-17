"use client";

import { addTrip, type SavedTrip } from "@/lib/accounts/savedData";
import { useI18n } from "@/i18n/client";
import { Button, ButtonLink } from "../../ui";
import { SAVED_COPY } from "./copy";
import { useTrips } from "./useTrips";

/** Saves the request behind a plan. Once saved, it leads to the list on the account page. */
export function SaveTripButton({ trip }: { trip: Omit<SavedTrip, "savedAt"> }) {
  const { locale } = useI18n();
  const c = SAVED_COPY[locale];
  const [trips, setTrips] = useTrips();
  const saved = trips.some((t) => t.hash === trip.hash);
  return (
    <div role="status">
      {saved ? (
        <ButtonLink href="/account" variant="secondary" className="w-full border-leaf/40! bg-leaf-soft! text-leaf!">{c.saved} · {c.title}</ButtonLink>
      ) : (
        <Button variant="secondary" className="w-full" onClick={() => setTrips((list) => addTrip(list, { ...trip, savedAt: Date.now() }))}>{c.save}</Button>
      )}
    </div>
  );
}
