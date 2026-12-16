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

/** All landmarks (for names) plus the pickable ones in `city` (Move, Match). */
export function useLandmarks(city: string = "bengaluru"): { landmarks: LandmarkLite[]; loading: boolean; offline: boolean; nameOf: (id: string) => string; byId: (id: string) => LandmarkLite | undefined } {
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
  // Pickers show one city's landmarks; names resolve for every city's plan.
  const pickable = state.list.filter((l) => (l.city ?? "bengaluru") === city);
  return { landmarks: pickable, loading: state.loading, offline: state.offline, nameOf, byId };
}
