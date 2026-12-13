"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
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
      { padding: [36, 36], animate: false },
    );
  }, [map, a, b, c, d]);
  return null;
}

export default function LegMapInner({ from, to }: { from: MapPoint; to: MapPoint }) {
  const bounds: LatLngBoundsExpression = [
    [from.lat, from.lon],
    [to.lat, to.lon],
  ];
  return (
    // Leaflet's zoom transition timer can outlive the map when navigating to Match.
    <MapContainer bounds={bounds} zoomAnimation={false} scrollWheelZoom={false} className="h-full w-full" attributionControl>
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
      <FitBounds a={from.lat} b={from.lon} c={to.lat} d={to.lon} />
      <Polyline positions={bounds} pathOptions={{ color: "#6b2fa0", weight: 4, dashArray: "6 8", opacity: 0.9 }} />
      <CircleMarker center={[from.lat, from.lon]} radius={9} pathOptions={{ color: "#1e1537", weight: 3, fillColor: "#ffc93c", fillOpacity: 1 }}>
        <Tooltip permanent direction="top" offset={[0, -8]}>
          {from.label}
        </Tooltip>
      </CircleMarker>
      <CircleMarker center={[to.lat, to.lon]} radius={9} pathOptions={{ color: "#1e1537", weight: 3, fillColor: "#1e8a4c", fillOpacity: 1 }}>
        <Tooltip permanent direction="top" offset={[0, -8]}>
          {to.label}
        </Tooltip>
      </CircleMarker>
    </MapContainer>
  );
}
