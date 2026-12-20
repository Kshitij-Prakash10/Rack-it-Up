"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Fragment, useEffect, useState } from "react";
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import { MODE_META } from "../format";
import { useTileWatch } from "./LegMapInner";
import { spreadPins, type TripLine, type TripStop } from "./tripStops";

function Fit({ stops }: { stops: TripStop[] }) {
  const map = useMap();
  useEffect(() => {
    map.fitBounds(stops.map((s) => [s.lat, s.lon] as [number, number]), { padding: [36, 36], maxZoom: 15, animate: false });
  }, [map, stops]);
  return null;
}

// The number is the only HTML here; names go through Leaflet's text options and React.
const PIN = 28;
const pin = (n: number, [dx, dy]: [number, number], active: boolean, day?: number) =>
  L.divIcon({
    className: [`trip-pin`, day ? `trip-pin-d${((day - 1) % 7) + 1}` : "", active ? "trip-pin-active" : ""].filter(Boolean).join(" "),
    html: String(n),
    iconSize: [PIN, PIN],
    iconAnchor: [PIN / 2 - dx, PIN / 2 - dy],
  });

/** Pins that would overlap at this zoom are nudged apart; the lines still end at the real places. */
function Pins({
  stops,
  activeLandmarkId,
  onPickLandmark,
  dayLabel,
}: {
  stops: TripStop[];
  activeLandmarkId: string | null;
  onPickLandmark?: (id: string) => void;
  dayLabel?: (day: number) => string;
}) {
  const map = useMap();
  // Fit is rendered after Pins, so this listener exists before Fit zooms the map.
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const nudges = spreadPins(stops.map((s) => map.project([s.lat, s.lon], zoom)), PIN + 1);
  return stops.map((s, i) => {
    const active = s.id === activeLandmarkId;
    return (
      // The list below the map names every stop, so markers don't add tab stops.
      <Marker
        key={s.key ?? s.id}
        position={[s.lat, s.lon]}
        icon={pin(s.n, nudges[i], active, s.day)}
        keyboard={false}
        alt={s.label}
        eventHandlers={onPickLandmark ? { click: () => onPickLandmark(s.id) } : undefined}
      >
        <Tooltip key={nudges[i].join()} direction="top" offset={[nudges[i][0], nudges[i][1] - PIN / 2]}>
          {s.day ? `${dayLabel?.(s.day) ?? s.day} · ` : ""}{s.label}
        </Tooltip>
      </Marker>
    );
  });
}

export default function TripMapInner({
  stops,
  lines,
  activeLandmarkId = null,
  onPickLandmark,
  onTilesFailed,
  dayLabel,
}: {
  stops: TripStop[];
  lines: TripLine[];
  activeLandmarkId?: string | null;
  onPickLandmark?: (id: string) => void;
  onTilesFailed: () => void;
  dayLabel?: (day: number) => string;
}) {
  const tileEvents = useTileWatch(onTilesFailed);
  const activeStop = activeLandmarkId ? stops.find((s) => s.id === activeLandmarkId) ?? null : null;
  return (
    <MapContainer center={[stops[0].lat, stops[0].lon]} zoom={12} scrollWheelZoom={false} className="h-full w-full">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
        eventHandlers={tileEvents}
      />
      {lines.map(({ id, mode, from, to }) => {
        const positions: Array<[number, number]> = [[from.lat, from.lon], [to.lat, to.lon]];
        const connected =
          activeStop !== null &&
          ((from.lat === activeStop.lat && from.lon === activeStop.lon) ||
            (to.lat === activeStop.lat && to.lon === activeStop.lon));
        const dimmed = activeStop !== null && !connected;
        return (
          <Fragment key={`${id}-${mode}`}>
            {/* White edge, so dark cab lines stay visible on the night map. */}
            <Polyline
              positions={positions}
              pathOptions={{ color: "#ffffff", weight: connected ? 10 : 8, opacity: dimmed ? 0.35 : 0.9 }}
              interactive={false}
            />
            <Polyline
              positions={positions}
              pathOptions={{
                color: MODE_META[mode].stroke,
                weight: connected ? 7 : 5,
                opacity: dimmed ? 0.35 : 1,
                dashArray: mode === "walk" ? "2 9" : undefined,
              }}
              interactive={false}
            />
          </Fragment>
        );
      })}
      <Pins stops={stops} activeLandmarkId={activeLandmarkId} onPickLandmark={onPickLandmark} dayLabel={dayLabel} />
      {/* After Pins: its zoom listener must be registered before this effect zooms the map. */}
      <Fit stops={stops} />
    </MapContainer>
  );
}
