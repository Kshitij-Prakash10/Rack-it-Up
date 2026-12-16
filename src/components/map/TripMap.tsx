"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import type { Itinerary } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { MODE_META } from "../format";
import { useLandmarks } from "../landmarks";
import { Segmented } from "../LegPicker";
import { Card } from "../ui";
import { MAP_COPY } from "./copy";
import { MapBoundary } from "./LegMap";
import { TRIP_MAP_COPY } from "./tripCopy";
import { tripDay } from "./tripStops";

const Inner = dynamic(() => import("./TripMapInner"), { ssr: false, loading: () => null });

/** One day of the plan on a map: numbered stops and rides in their mode's colour. Hidden when there is nothing to draw. */
export function TripMap({ itinerary }: { itinerary: Itinerary }) {
  const { t, locale } = useI18n();
  const c = TRIP_MAP_COPY[locale];
  const shared = MAP_COPY[locale];
  const { all } = useLandmarks();
  const [picked, setPicked] = useState(1);
  const [tilesFailed, setTilesFailed] = useState(false);
  const day = Math.min(picked, itinerary.days);
  const { stops, lines } = useMemo(() => {
    const places = new Map(all.map((l) => [l.id, l]));
    return tripDay(itinerary, day, (id) => places.get(id));
  }, [itinerary, day, all]);

  // A one-day trip with nothing to draw (or no place list) has no use for a map.
  if (stops.length < 2 && itinerary.days === 1) return null;
  if (all.every((l) => l.lat === null)) return null;

  const modes = [...new Set(lines.map((l) => l.mode))];
  const days = Array.from({ length: itinerary.days }, (_, i) => String(i + 1));
  return (
    <MapBoundary fallback={null}>
      <Card className="p-4 sm:p-5">
        <div className="mb-3">
          <h2 className="text-lg font-bold">{c.title}</h2>
          <p className="text-sm text-ink-soft">{c.hint}</p>
        </div>
        {days.length > 1 ? (
          <div className="mb-3">
            <Segmented label={c.pickDay} value={String(day)} options={days.map((d) => ({ value: d, label: t.plan.day(Number(d)) }))} onChange={(d) => setPicked(Number(d))} />
          </div>
        ) : null}
        <div className="relative isolate h-72 overflow-hidden rounded-[16px] border border-line bg-paper sm:h-80">
          {stops.length > 0 ? <Inner stops={stops} lines={lines} onTilesFailed={() => setTilesFailed(true)} /> : null}
          <span className="pointer-events-none absolute right-2 top-2 z-[500] rounded-full bg-card/95 px-2 py-0.5 text-xs font-medium text-ink-soft shadow-sm">
            {shared.lineLabel}
          </span>
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-ink-soft">
          {modes.map((mode) => (
            <li key={mode} className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-1.5 w-5 rounded-full ring-1 ring-line" style={{ background: MODE_META[mode].color }} />
              {t.modes[mode]}
            </li>
          ))}
        </ul>
        {tilesFailed ? <p className="mt-1 text-xs text-ink-soft" role="status">{shared.tilesFailed}</p> : null}
        <ol className="sr-only">
          {stops.map((s) => <li key={s.id} value={s.n}>{s.label}</li>)}
        </ol>
      </Card>
    </MapBoundary>
  );
}
