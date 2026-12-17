"use client";

import { useEffect, useState } from "react";
import { getJson } from "./api";
import { prettifyId } from "./format";

export interface LandmarkLite {
  id: string;
  name: string;
  area: string;
  kind: string;
  lat: number | null;
  lon: number | null;
  publicPickup: boolean;
  /** Missing in the offline fallback list (all Bengaluru). */
  city?: string;
}

/** Hero landmark IDs (docs/INTERFACES.md) — used only if /api/landmarks is unavailable. */
const HERO_IDS = [
  "blr_airport", "indiranagar", "mg_road", "majestic", "cubbon_park", "lalbagh", "koramangala", "church_street",
  "bangalore_palace", "vv_puram", "ulsoor_lake", "commercial_street", "iskcon", "tipu_palace", "malleshwaram", "jayanagar",
];

const FALLBACK: LandmarkLite[] = HERO_IDS.map((id) => ({
  id,
  name: id === "blr_airport" ? "Kempegowda Airport (BLR)" : prettifyId(id),
  area: "",
  kind: "area",
  lat: null,
  lon: null,
  publicPickup: false,
}));

let cache: LandmarkLite[] | null = null;
let inflight: Promise<LandmarkLite[]> | null = null;

function load(): Promise<LandmarkLite[]> {
  if (cache) return Promise.resolve(cache);
  inflight ??= getJson<{ landmarks: LandmarkLite[] }>("/api/landmarks?city=all", { timeoutMs: 10_000 })
    .then((r) => {
      if (!Array.isArray(r.landmarks) || r.landmarks.length === 0) throw new Error("empty");
      cache = r.landmarks;
      return cache;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** All landmarks (for names), plus the pickable ones in `city` (Bengaluru by default, where Match works). */
export function useLandmarks(city: string = "bengaluru"): { landmarks: LandmarkLite[]; all: LandmarkLite[]; loading: boolean; offline: boolean; nameOf: (id: string) => string; byId: (id: string) => LandmarkLite | undefined } {
  const [state, setState] = useState<{ list: LandmarkLite[]; loading: boolean; offline: boolean }>(() =>
    cache ? { list: cache, loading: false, offline: false } : { list: FALLBACK, loading: true, offline: false },
  );

  useEffect(() => {
    if (cache) return;
    let alive = true;
    load()
      .then((list) => alive && setState({ list, loading: false, offline: false }))
      .catch(() => alive && setState({ list: FALLBACK, loading: false, offline: true }));
    return () => {
      alive = false;
    };
  }, []);

  const byId = (id: string) => state.list.find((l) => l.id === id);
  const nameOf = (id: string) => byId(id)?.name ?? prettifyId(id);
  // `landmarks`: one city's places for pickers; `all`: every city (Move filters by its city picker). Names resolve for every city.
  const pickable = state.list.filter((l) => (l.city ?? "bengaluru") === city);
  return { landmarks: pickable, all: state.list, loading: state.loading, offline: state.offline, nameOf, byId };
}

/** Sensible first leg for a city: its airport (or station) to its first stay area. */
export function defaultLeg(list: LandmarkLite[]): { from: string; to: string } | null {
  const start = list.find((l) => l.kind === "airport") ?? list.find((l) => l.kind === "station") ?? list[0];
  const end = list.find((l) => l.kind === "hostel_area" && l.id !== start?.id) ?? list.find((l) => l.id !== start?.id);
  return start && end ? { from: start.id, to: end.id } : null;
}
