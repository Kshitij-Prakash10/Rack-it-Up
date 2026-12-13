import type { TransportOption, TransportResponse } from "@/lib/schemas";

/** Source ID → publisher and title, from tariffs.json `sources` (built on the server). */
export type SourceNames = Record<string, { publisher: string; title: string }>;

export type FareBadge = "est" | "tariff" | "tariff-est-distance" | "none";

/** A published tariff applied to a straight-line distance is still an estimate. */
export function routingAwareFareBadge(o: Pick<TransportOption, "costEstimated" | "costMaxInr">, routing: TransportResponse["routingSource"]): FareBadge {
  if (o.costEstimated) return "est";
  if (o.costMaxInr <= 0) return "none";
  return routing === "haversine" ? "tariff-est-distance" : "tariff";
}

/** Unique publisher names in source order; unknown IDs are shown as they are. */
export function publisherNames(ids: string[], names: SourceNames): string[] {
  return Array.from(new Set(ids.map((id) => names[id]?.publisher ?? id)));
}
