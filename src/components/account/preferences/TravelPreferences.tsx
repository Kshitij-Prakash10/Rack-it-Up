"use client";

import Link from "next/link";
import { useId, useMemo, useState, useSyncExternalStore } from "react";
import { City, SafetyPref } from "@/lib/schemas";
import { CITY_INFO } from "@/lib/seed/cities";
import { useI18n } from "@/i18n/client";
import { buttonClass } from "@/components/ui";
import { PREFS_COPY } from "./copy";
import {
  clearTravelPrefs,
  deviceStorage,
  moveHrefFor,
  parseTravelPrefs,
  readRawTravelPrefs,
  TRAVEL_PREFS_EVENT,
  TRAVEL_PREFS_KEY,
  writeTravelPrefs,
  type Leg,
  type TravelPrefs,
} from "./storage";

const selectCls =
  "mt-1 block w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-[15px] font-medium text-ink focus-visible:outline-2 focus-visible:outline-metro";

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === TRAVEL_PREFS_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(TRAVEL_PREFS_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(TRAVEL_PREFS_EVENT, onChange);
  };
}

// The snapshot is the raw string, so React compares a primitive; parsing happens in useMemo.
const getSnapshot = () => readRawTravelPrefs();
const getServerSnapshot = () => null;

type Status = "saved" | "cleared" | "blocked" | null;

/** Home city and night-travel defaults, saved in this browser's localStorage. Works signed in or as a guest. */
export function TravelPreferences({ legs }: { legs: Partial<Record<City, Leg>> }) {
  const { locale, t } = useI18n();
  const c = PREFS_COPY[locale];
  const id = useId();
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const prefs = useMemo(() => parseTravelPrefs(raw), [raw]);
  const [status, setStatus] = useState<Status>(null);

  function save(next: TravelPrefs) {
    const ok = writeTravelPrefs(next, deviceStorage());
    setStatus(ok ? "saved" : "blocked");
    window.dispatchEvent(new Event(TRAVEL_PREFS_EVENT));
  }

  return (
    <section lang={locale} aria-labelledby={`${id}-title`} className="space-y-4 border-t border-line pt-5" data-testid="travel-prefs">
      <div>
        <h2 id={`${id}-title`} className="text-lg font-bold leading-tight">
          {c.title}
        </h2>
        <p className="mt-1 text-sm text-ink-soft">{c.savedOnDevice}</p>
      </div>

      <label className="block text-sm font-semibold">
        {c.homeCity}
        <select
          className={selectCls}
          value={prefs.homeCity ?? ""}
          aria-describedby={`${id}-city-hint`}
          onChange={(e) => {
            const v = City.safeParse(e.target.value);
            save({ ...prefs, homeCity: v.success ? v.data : null });
          }}
        >
          <option value="">{c.noDefault}</option>
          {City.options.map((city) => (
            <option key={city} value={city}>
              {CITY_INFO[city].label}
            </option>
          ))}
        </select>
      </label>
      <p id={`${id}-city-hint`} className="-mt-2 text-sm text-ink-soft">
        {c.homeCityHint(t.nav.move)}
      </p>

      <label className="block text-sm font-semibold">
        {c.night}
        <select
          className={selectCls}
          value={prefs.nightSafety ?? ""}
          aria-describedby={`${id}-night-hint`}
          onChange={(e) => {
            const v = SafetyPref.safeParse(e.target.value);
            save({ ...prefs, nightSafety: v.success ? v.data : null });
          }}
        >
          <option value="">{c.noDefault}</option>
          <option value="high">{c.nightHigh}</option>
          <option value="standard">{c.nightStandard}</option>
        </select>
      </label>
      <p id={`${id}-night-hint`} className="-mt-2 text-sm text-ink-soft">
        {c.nightHint}
      </p>

      <p role="status" aria-live="polite" className={`min-h-5 text-sm font-semibold ${status === "blocked" ? "text-signal" : "text-ink-soft"}`}>
        {status === "saved" ? c.saved : status === "cleared" ? c.cleared : status === "blocked" ? c.storageBlocked : ""}
      </p>

      <div className="flex flex-wrap gap-3">
        <Link href={moveHrefFor(prefs, legs)} className={buttonClass("secondary", "md", "focus-visible:outline-2 focus-visible:outline-metro")}>
          {c.openMove}
        </Link>
        <button
          type="button"
          onClick={() => {
            const ok = clearTravelPrefs(deviceStorage());
            setStatus(ok ? "cleared" : "blocked");
            window.dispatchEvent(new Event(TRAVEL_PREFS_EVENT));
          }}
          className={buttonClass("danger", "md", "focus-visible:outline-2 focus-visible:outline-metro")}
        >
          {c.clear}
        </button>
      </div>
    </section>
  );
}
