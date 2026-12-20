import type { Itinerary, Mode } from "@/lib/schemas";
import type { LatLon } from "./geometry";

/** Pure: turns one day of an itinerary into numbered stops and the rides between them. */

type Day = Pick<Itinerary, "items" | "legs">;

/** Landmarks in the order the day first reaches them. A place visited twice (the hostel) keeps its first position. */
export function stopOrder({ items, legs }: Day, day: number): string[] {
  const ids = [
    ...legs.filter((l) => l.day === day).flatMap((l) => [l.fromLandmarkId, l.toLandmarkId]),
    ...items
      .filter((i) => i.day === day)
      .sort((a, b) => a.order - b.order)
      .flatMap((i) => (i.placeLandmarkId ? [i.placeLandmarkId] : [])),
  ];
  return [...new Set(ids)];
}

export interface TripStop extends LatLon {
  id: string;
  /** Position in stopOrder, from 1. The itinerary list shows the same number. */
  n: number;
  label: string;
  /** Set in the all-days view: which day the stop belongs to (pins take that day's colour). */
  day?: number;
  /** Unique across days; a place visited on two days (the hostel) has one stop per day. */
  key?: string;
}

export interface TripLine {
  id: string;
  mode: Mode;
  from: LatLon;
  to: LatLon;
}

/** Stops and rides that can be drawn; anything without coordinates is left out and the numbers stay as in the list. */
export function tripDay(
  itinerary: Day,
  day: number,
  place: (id: string) => { name: string; lat: number | null; lon: number | null } | undefined,
): { stops: TripStop[]; lines: TripLine[] } {
  const stops = stopOrder(itinerary, day).flatMap((id, i): TripStop[] => {
    const p = place(id);
    return p && p.lat !== null && p.lon !== null ? [{ id, n: i + 1, label: p.name, lat: p.lat, lon: p.lon }] : [];
  });
  const at = new Map(stops.map((s) => [s.id, s]));
  const lines = itinerary.legs
    .filter((l) => l.day === day)
    .flatMap((l): TripLine[] => {
      const from = at.get(l.fromLandmarkId);
      const to = at.get(l.toLandmarkId);
      return from && to && from !== to ? [{ id: l.id, mode: l.chosenMode, from, to }] : [];
    });
  return { stops, lines };
}

/** Nudges for pins (in pixels) so none covers another's number. Far-apart pins get [0, 0]. */
export function spreadPins(points: Array<{ x: number; y: number }>, gap: number): Array<[number, number]> {
  const at = points.map((p) => ({ ...p }));
  for (let round = 0; round < 60; round++) {
    let moved = false;
    for (let i = 0; i < at.length; i++) {
      for (let j = i + 1; j < at.length; j++) {
        const dx = at[j].x - at[i].x;
        const dy = at[j].y - at[i].y;
        const d = Math.hypot(dx, dy);
        if (d >= gap - 0.5) continue;
        // Same spot: pick a direction from the index so the result is stable.
        const [ux, uy] = d > 0.01 ? [dx / d, dy / d] : [Math.cos(j), Math.sin(j)];
        const push = (gap - d) / 2;
        at[i].x -= ux * push;
        at[i].y -= uy * push;
        at[j].x += ux * push;
        at[j].y += uy * push;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return at.map((p, i) => [Math.round(p.x - points[i].x), Math.round(p.y - points[i].y)]);
}

/** Every day at once: each day's numbered stops (numbers as in that day's list) and rides, tagged with the day. */
export function tripAll(
  itinerary: Day & { days: number },
  place: (id: string) => { name: string; lat: number | null; lon: number | null } | undefined,
): { stops: TripStop[]; lines: TripLine[] } {
  const stops: TripStop[] = [];
  const lines: TripLine[] = [];
  for (let day = 1; day <= itinerary.days; day++) {
    const one = tripDay(itinerary, day, place);
    stops.push(...one.stops.map((s) => ({ ...s, day, key: `${day}:${s.id}` })));
    lines.push(...one.lines);
  }
  return { stops, lines };
}
