"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import type { LatLngBoundsExpression } from "leaflet";

export interface MapPoint {
  lat: number;
  lon: number;
  label: string;
}

function FitBounds({ a, b, c, d }: { a: number; b: number; c: number; d: number }) {
  const map = useMap();
  useEffect(() => {
    map.fitBounds(
      [
        [a, b],
        [c, d],
      ],
      // Extra padding so labels and the "straight line" badge never clip at edges.
      // No animation: if tiles fail we swap this map for the schematic, and an unfinished
      // zoom animation on a removed map throws Leaflet's "_leaflet_pos" error.
      { paddingTopLeft: [52, 68], paddingBottomRight: [52, 48], animate: false },
    );
  }, [map, a, b, c, d]);
  return null;
}

/** No tile at all after this long counts as a failure (offline, blocked tile host). */
export const TILE_TIMEOUT_MS = 6000;
/** This many tile errors with zero successes counts as a failure before the timeout. */
export const TILE_ERROR_LIMIT = 4;

/** Calls onFail once when tiles clearly aren't arriving: many errors and no successes, or nothing in time. */
export function useTileWatch(onFail: (() => void) | undefined) {
  const s = useRef({ loads: 0, errors: 0, done: false });
  const fail = () => {
    if (s.current.done || s.current.loads > 0) return;
    s.current.done = true;
    onFail?.();
  };
  const failRef = useRef(fail);
  useEffect(() => {
    failRef.current = fail;
  });
  useEffect(() => {
    const id = setTimeout(() => failRef.current(), TILE_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, []);
  return {
    tileload: () => {
      s.current.loads += 1;
    },
    tileerror: () => {
      s.current.errors += 1;
      if (s.current.errors >= TILE_ERROR_LIMIT) fail();
    },
    // Fired once every visible tile has settled, errors included.
    load: () => {
      if (s.current.errors > 0) fail();
    },
  };
}

export default function LegMapInner({ from, to, onTilesFailed }: { from: MapPoint; to: MapPoint; onTilesFailed?: () => void }) {
  const tileEvents = useTileWatch(onTilesFailed);
  const bounds: LatLngBoundsExpression = [
    [from.lat, from.lon],
    [to.lat, to.lon],
  ];
  const fromDir = from.lon > to.lon ? "left" : "right";
  const toDir = to.lon >= from.lon ? "left" : "right";
  return (
    <MapContainer bounds={bounds} scrollWheelZoom={false} className="h-full w-full" attributionControl>
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
        eventHandlers={tileEvents}
      />
      <FitBounds a={from.lat} b={from.lon} c={to.lat} d={to.lon} />
      <Polyline positions={bounds} pathOptions={{ color: "#5324c4", weight: 4, dashArray: "6 8", opacity: 0.9 }} />
      <CircleMarker center={[from.lat, from.lon]} radius={9} pathOptions={{ color: "#120d24", weight: 3, fillColor: "#ffc837", fillOpacity: 1 }}>
        <Tooltip permanent direction={fromDir} offset={fromDir === "left" ? [-10, 0] : [10, 0]} className="sj-map-tip">
          {from.label}
        </Tooltip>
      </CircleMarker>
      <CircleMarker center={[to.lat, to.lon]} radius={9} pathOptions={{ color: "#120d24", weight: 3, fillColor: "#117045", fillOpacity: 1 }}>
        <Tooltip permanent direction={toDir} offset={toDir === "left" ? [-10, 0] : [10, 0]} className="sj-map-tip">
          {to.label}
        </Tooltip>
      </CircleMarker>
    </MapContainer>
  );
}
