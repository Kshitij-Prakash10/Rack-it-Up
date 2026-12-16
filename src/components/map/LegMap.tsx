"use client";

import dynamic from "next/dynamic";
import { Component, useId, useState, type ReactNode } from "react";
import { useI18n } from "@/i18n/client";
import { formatMinutes } from "../format";
import { MAP_COPY } from "./copy";
import { formatKmShort, haversineKm } from "./geometry";
import type { MapPoint } from "./LegMapInner";
import { RouteSchematic } from "./RouteSchematic";

// The schematic underneath is the loading state, so the dynamic chunk itself renders nothing while it loads.
const Inner = dynamic(() => import("./LegMapInner"), { ssr: false, loading: () => null });

export class MapBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const positive = (n: number | null): n is number => n !== null && Number.isFinite(n) && n > 0;

/**
 * Approximate leg map (straight line, honestly labelled). Never breaks the page: a tile-free SVG sketch
 * is shown while Leaflet loads, when tiles fail and when Leaflet throws; missing coordinates show a note.
 * `roadKm` / `roadMinutes` are optional figures the caller already has; nothing extra is fetched.
 */
export function LegMap({
  from,
  to,
  className = "h-56 sm:h-64",
  roadKm = null,
  roadMinutes = null,
}: {
  from: MapPoint | null;
  to: MapPoint | null;
  className?: string;
  roadKm?: number | null;
  roadMinutes?: number | null;
}) {
  const { t, locale } = useI18n();
  const c = MAP_COPY[locale];
  const [tilesFailed, setTilesFailed] = useState(false);
  const afterId = useId();

  if (!from || !to) {
    return (
      <div className={`relative isolate overflow-hidden rounded-[20px] border border-line ${className}`}>
        <div className="grid h-full w-full place-items-center bg-paper px-4 text-center text-sm text-ink-soft">{t.map.missing}</div>
      </div>
    );
  }

  const straight = formatKmShort(haversineKm(from, to));
  const roadText =
    positive(roadKm) || positive(roadMinutes)
      ? c.road(positive(roadKm) ? formatKmShort(roadKm) : null, positive(roadMinutes) ? formatMinutes(roadMinutes) : null)
      : null;

  return (
    <figure className="m-0" data-map-mode={tilesFailed ? "schematic" : "tiles"}>
      <a
        href={`#${afterId}`}
        className="sr-only focus:not-sr-only focus:mb-2 focus:inline-block focus:rounded-full focus:bg-card focus:px-3 focus:py-1 focus:text-sm focus:font-semibold"
      >
        {c.skip}
      </a>
      <div className={`relative isolate overflow-hidden rounded-[20px] border border-line bg-paper ${className}`}>
        {/* Tile-free sketch: SSR/loading placeholder, tile-failure fallback and error fallback. Leaflet covers it when it works. */}
        <div className="absolute inset-0" data-testid="map-schematic-layer">
          <RouteSchematic from={from} to={to} fromLabel={from.label} toLabel={to.label} north={c.north} />
          <span className="absolute bottom-0 right-0 rounded-tl-md bg-card/90 px-1.5 py-0.5 text-[11px] text-ink-soft">{c.attribution}</span>
        </div>
        {tilesFailed ? null : (
          <div className="absolute inset-0 z-[1]">
            <MapBoundary fallback={null}>
              <Inner from={from} to={to} onTilesFailed={() => setTilesFailed(true)} />
            </MapBoundary>
          </div>
        )}
        <span className="pointer-events-none absolute right-2 top-2 z-[500] max-w-[70%] rounded-full bg-card/95 px-2 py-0.5 text-right text-xs font-medium text-ink-soft shadow-sm">
          {c.lineLabel}
        </span>
      </div>
      <figcaption id={afterId} tabIndex={-1} className="mt-1.5 px-1 text-xs text-ink-soft outline-none" aria-live="polite">
        {tilesFailed ? <span className="block">{c.tilesFailed}</span> : null}
        <span aria-hidden="true">{c.straight(straight)}</span>
        {roadText ? <span> · {roadText}</span> : null}
        <span className="sr-only">{c.summary(from.label, to.label, straight)}</span>
      </figcaption>
    </figure>
  );
}
