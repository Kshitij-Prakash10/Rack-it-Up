"use client";

import Link from "next/link";
import { useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { SignOutButton } from "./AuthPanel";

export interface SavedTripCardData {
  id: string;
  title: string;
  city: string;
  original_query: string;
  created_at: string;
  itinerary: {
    days: number;
    totals: { totalInr: number };
  };
}

export function SavedTripsList({ initialTrips }: { initialTrips: SavedTripCardData[] }) {
  const [trips, setTrips] = useState(initialTrips);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  async function remove(id: string) {
    if (!window.confirm("Remove this saved trip from your account?")) return;
    setPending(id);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/saved-trips/" + encodeURIComponent(id), { method: "DELETE" });
      if (!response.ok) throw new Error(response.status === 401 ? "Sign in again to manage saved trips." : "Could not remove this trip.");
      setTrips((current) => current.filter((trip) => trip.id !== id));
      setNotice("Trip removed.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not remove this trip.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-2 inline-flex rounded-full bg-metro-soft px-3 py-1 text-xs font-bold uppercase tracking-wide text-metro">Your account</p>
          <h1 className="text-4xl font-extrabold sm:text-5xl">Saved trips</h1>
          <p className="mt-2 max-w-xl text-ink-soft">Only you can read or remove these plans. Your account is protected by Supabase Auth and database row-level security.</p>
        </div>
        <SignOutButton />
      </div>

      {notice ? <p role="status" className="rounded-xl bg-leaf-soft px-4 py-3 text-sm text-leaf">{notice}</p> : null}
      {error ? <p role="alert" className="rounded-xl bg-signal-soft px-4 py-3 text-sm text-signal">{error}</p> : null}

      {trips.length === 0 ? (
        <section className="rounded-[22px] border border-dashed border-line bg-card px-5 py-10 text-center">
          <p aria-hidden className="text-4xl">🧳</p>
          <h2 className="mt-3 text-xl font-bold">No saved trips yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">Build a Bengaluru itinerary, then choose Save trip to keep a private copy here.</p>
          <Link href="/plan" className={buttonClass("primary", "md", "mt-5")}>Plan a trip</Link>
        </section>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {trips.map((trip) => (
            <li key={trip.id} className="rounded-[20px] border border-line bg-card p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-metro">{trip.city} · {trip.itinerary.days} days</p>
                  <h2 className="mt-1 text-lg font-bold">{trip.title}</h2>
                  <p className="mt-1 text-sm text-ink-soft">Estimated total ~₹{trip.itinerary.totals.totalInr.toLocaleString("en-IN")}</p>
                </div>
                <span aria-hidden className="text-2xl">🚆</span>
              </div>
              <p className="mt-3 line-clamp-2 text-sm text-ink-soft">{trip.original_query || "Saved itinerary"}</p>
              <p className="mt-3 text-xs text-ink-soft">Saved {new Date(trip.created_at).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {trip.original_query ? (
                  <Link href={"/plan?q=" + encodeURIComponent(trip.original_query)} className={buttonClass("secondary", "sm")}>Rebuild from prompt</Link>
                ) : null}
                <button type="button" onClick={() => void remove(trip.id)} disabled={pending === trip.id} className={buttonClass("danger", "sm")}>
                  {pending === trip.id ? "Removing…" : "Remove"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
