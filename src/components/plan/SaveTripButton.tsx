"use client";

import Link from "next/link";
import { useState } from "react";
import type { Itinerary } from "@/lib/schemas";
import { buttonClass } from "@/components/ui/Button";

export function SaveTripButton({ itinerary, originalQuery }: { itinerary: Itinerary; originalQuery: string }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function save() {
    setBusy(true);
    setNotice(null);
    try {
      const title = itinerary.days + "-day " + itinerary.city.replaceAll("_", " ") + " trip plan";
      const response = await fetch("/api/saved-trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, originalQuery: originalQuery.trim().slice(0, 500), itinerary }),
      });
      if (response.status === 401) {
        setNotice("Sign in to save a private copy of this trip.");
        return;
      }
      if (response.status === 503) {
        setNotice("Connect Supabase to enable saved trips. See the setup guide.");
        return;
      }
      if (!response.ok) throw new Error("Could not save this plan. Try again.");
      setSaved(true);
      setNotice("Saved privately to your account.");
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "Could not save this plan. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {saved ? (
        <Link href="/saved" className={buttonClass("secondary", "sm")}>View saved trips</Link>
      ) : (
        <button type="button" onClick={() => void save()} disabled={busy} className={buttonClass("secondary", "sm")}>
          {busy ? "Saving…" : "Save trip"}
        </button>
      )}
      {notice ? (
        <span className="text-xs text-ink-soft" role="status">
          {notice.startsWith("Sign in") ? (
            <>{notice} <Link className="font-semibold text-metro underline" href={"/login?next=" + encodeURIComponent("/plan?q=" + originalQuery)}>Sign in</Link></>
          ) : notice}
        </span>
      ) : null}
    </div>
  );
}
