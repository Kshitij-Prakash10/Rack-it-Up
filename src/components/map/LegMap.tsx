"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode } from "react";
import type { MapPoint } from "./LegMapInner";

const Inner = dynamic(() => import("./LegMapInner"), {
  ssr: false,
  loading: () => <div className="skeleton h-full w-full" aria-label="Loading map" />,
});

class MapBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Approximate leg map (straight line). Never breaks the page: errors and missing coordinates show a placeholder. */
export function LegMap({ from, to, className = "h-56 sm:h-64" }: { from: MapPoint | null; to: MapPoint | null; className?: string }) {
  const placeholder = (msg: string) => (
    <div className="grid h-full w-full place-items-center bg-paper px-4 text-center text-sm text-ink-soft">{msg}</div>
  );
  return (
    <div className={`relative isolate overflow-hidden rounded-[20px] border border-line ${className}`}>
      {from && to ? (
        <MapBoundary fallback={placeholder("Map couldn't load. The comparison below still works.")}>
          <Inner from={from} to={to} />
        </MapBoundary>
      ) : (
        placeholder("Map appears when landmark locations are available.")
      )}
      <span className="pointer-events-none absolute right-2 top-2 z-[500] rounded-full bg-card/95 px-2 py-0.5 text-xs font-medium text-ink-soft shadow-sm">
        Straight line · approximate
      </span>
    </div>
  );
}
