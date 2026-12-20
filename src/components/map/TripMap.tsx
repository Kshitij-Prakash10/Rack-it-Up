"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import type { Itinerary } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { MODE_META } from "../format";
import { useLandmarks } from "../landmarks";
import { Segmented } from "../LegPicker";
import { lessMotion } from "../motion/lessMotion";
import { Card } from "../ui";
import { MAP_COPY } from "./copy";
import { MapBoundary } from "./LegMap";
import { TRIP_MAP_COPY } from "./tripCopy";
import { tripAll, tripDay } from "./tripStops";

/** Pin colours per day in the all-days view (dark text on each; see .trip-pin-dN). */
export const DAY_COLORS = ["#ffc93c", "#7fd3ff", "#ff9ecb", "#9be38a", "#c9adff", "#ffb27a", "#7fe3d3"];

const Inner = dynamic(() => import("./TripMapInner"), { ssr: false, loading: () => null });

/** One day of the plan on a map: numbered stops and rides in their mode's colour. Hidden when there is nothing to draw. */
export function TripMap({
  itinerary,
  activeLandmarkId = null,
  onHoverLandmark,
  onPickLandmark,
}: {
  itinerary: Itinerary;
  activeLandmarkId?: string | null;
  onHoverLandmark?: (id: string | null) => void;
  onPickLandmark?: (id: string) => void;
}) {
  const { t, locale } = useI18n();
  const c = TRIP_MAP_COPY[locale];
  const shared = MAP_COPY[locale];
  const { all } = useLandmarks();
  const [picked, setPicked] = useState<number | "all">(1);
  const [tilesFailed, setTilesFailed] = useState(false);
  const [replaying, setReplaying] = useState(false);
  const [replayIdx, setReplayIdx] = useState<number>(-1);
  const allDays = picked === "all" && itinerary.days > 1;
  const day = picked === "all" ? 1 : Math.min(picked, itinerary.days);
  const { stops, lines } = useMemo(() => {
    const places = new Map(all.map((l) => [l.id, l]));
    return allDays ? tripAll(itinerary, (id) => places.get(id)) : tripDay(itinerary, day, (id) => places.get(id));
  }, [itinerary, day, all, allDays]);

  useEffect(() => {
    if (!replaying || stops.length < 2) return;
    if (lessMotion()) {
      const stopTimer = window.setTimeout(() => setReplaying(false), 0);
      return () => window.clearTimeout(stopTimer);
    }
    const id = window.setInterval(() => {
      setReplayIdx((cur) => {
        const next = cur + 1;
        if (next >= stops.length) {
          setReplaying(false);
          onHoverLandmark?.(null);
          return -1;
        }
        onHoverLandmark?.(stops[next].id);
        return next;
      });
    }, 650);
    return () => window.clearInterval(id);
  }, [replaying, stops, onHoverLandmark]);

  // A one-day trip with nothing to draw (or no place list) has no use for a map.
  if (stops.length < 2 && itinerary.days === 1) return null;
  if (all.every((l) => l.lat === null)) return null;

  const modes = [...new Set(lines.map((l) => l.mode))];
  const days = Array.from({ length: itinerary.days }, (_, i) => String(i + 1));
  const shownActive = replaying && replayIdx >= 0 && stops[replayIdx] ? stops[replayIdx].id : activeLandmarkId;
  return (
    <MapBoundary fallback={null}>
      <Card className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">{c.title}</h2>
            <p className="text-sm text-ink-soft">{allDays ? c.allHint : c.hint}</p>
          </div>
          {stops.length >= 2 && !allDays ? (
            <button
              type="button"
              onClick={() => {
                if (replaying) {
                  setReplaying(false);
                  setReplayIdx(-1);
                  onHoverLandmark?.(null);
                } else {
                  setReplayIdx(0);
                  onHoverLandmark?.(stops[0].id);
                  setReplaying(true);
                }
              }}
              className="press rounded-full border border-line bg-paper px-3 py-1 text-xs font-bold text-ink transition-colors hover:border-metro hover:text-metro"
            >
              {replaying ? t.redesign.stopReplay : t.redesign.replayDay}
            </button>
          ) : null}
        </div>
        {days.length > 1 ? (
          <div className="mb-3">
            <Segmented
              label={c.pickDay}
              value={allDays ? "all" : String(day)}
              options={[...days.map((d) => ({ value: d, label: t.plan.day(Number(d)) })), { value: "all", label: c.allDays }]}
              onChange={(d) => {
                setReplaying(false);
                setReplayIdx(-1);
                setPicked(d === "all" ? "all" : Number(d));
              }}
            />
          </div>
        ) : null}
        <div className="relative isolate h-72 overflow-hidden rounded-[16px] border border-line bg-paper sm:h-80">
          {stops.length > 0 ? (
            <Inner
              stops={stops}
              lines={lines}
              activeLandmarkId={shownActive}
              onPickLandmark={onPickLandmark}
              onTilesFailed={() => setTilesFailed(true)}
              dayLabel={allDays ? (d) => t.plan.day(d) : undefined}
            />
          ) : null}
          <span className="pointer-events-none absolute right-2 top-2 z-[500] rounded-full bg-card/95 px-2 py-0.5 text-xs font-medium text-ink-soft shadow-sm">
            {shared.lineLabel}
          </span>
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-ink-soft">
          {allDays ? days.map((d) => (
            <li key={`day-${d}`} className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-3 w-3 rounded-full border-2 border-ink" style={{ background: DAY_COLORS[(Number(d) - 1) % DAY_COLORS.length] }} />
              {t.plan.day(Number(d))}
            </li>
          )) : null}
          {modes.map((mode) => (
            <li key={mode} className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-1.5 w-5 rounded-full ring-1 ring-line" style={{ background: MODE_META[mode].color }} />
              {t.modes[mode]}
            </li>
          ))}
        </ul>
        {tilesFailed ? <p className="mt-1 text-xs text-ink-soft" role="status">{shared.tilesFailed}</p> : null}
        <ol className="sr-only">
          {stops.map((s) => <li key={s.key ?? s.id} value={s.n}>{s.day ? `${t.plan.day(s.day)}: ` : ""}{s.label}</li>)}
        </ol>
      </Card>
    </MapBoundary>
  );
}
