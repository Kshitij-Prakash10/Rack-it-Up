import { compareLeg } from "@/features/transport";
import type { Mode } from "@/lib/schemas";

export type ScenarioId = "day" | "night" | "rain";

export interface HeroOption {
  id: string;
  label: string;
  primaryMode: Mode;
  costMinInr: number;
  costMaxInr: number;
  costEstimated: boolean;
  minutes: number;
  co2g: number;
  winner: boolean;
  excluded: boolean;
  hasNightPenalty: boolean;
  hasRainPenalty: boolean;
}

export interface HeroScenario {
  id: ScenarioId;
  departAt: string;
  reason: string;
  options: HeroOption[];
}

const SCENARIO_CONFIG: ReadonlyArray<{
  id: ScenarioId;
  departAt: string;
  safety: "standard" | "high";
  precip: number;
}> = [
  { id: "day", departAt: "14:00", safety: "standard", precip: 0 },
  { id: "night", departAt: "22:00", safety: "high", precip: 0 },
  { id: "rain", departAt: "22:00", safety: "high", precip: 80 },
];

/**
 * Compute real cached-OSRM transport comparisons for MG Road → Indiranagar
 * across Afternoon, Night (22:00), and Rain so the /home hero card uses
 * live deterministic scoring with zero hard-coded fares.
 */
export async function buildHeroScenarios(): Promise<Record<ScenarioId, HeroScenario>> {
  const entries = await Promise.all(
    SCENARIO_CONFIG.map(async (cfg) => {
      const res = await compareLeg(
        {
          city: "bengaluru",
          fromLandmarkId: "mg_road",
          toLandmarkId: "indiranagar",
          from: null,
          to: null,
          departAt: cfg.departAt,
          preference: "balanced",
          safety: cfg.safety,
          partySize: 1,
          rainCheck: false,
        },
        { network: false, withReason: false, precipProbabilityOverride: cfg.precip },
      );

      const ranked = [...res.options]
        .filter((o) => !o.excluded)
        .sort((a, b) => a.rank - b.rank)
        .slice(0, 3);

      const options: HeroOption[] = ranked.map((o) => ({
        id: o.id,
        label: o.label,
        primaryMode: o.modes[0] ?? "auto",
        costMinInr: o.costMinInr,
        costMaxInr: o.costMaxInr,
        costEstimated: o.costEstimated,
        minutes: o.minutes,
        co2g: o.co2g,
        winner: o.id === res.recommendedId,
        excluded: o.excluded,
        hasNightPenalty: o.penalties.nightBus > 0 || o.penalties.nightWalk > 0,
        hasRainPenalty: o.penalties.rain > 0,
      }));

      return [cfg.id, { id: cfg.id, departAt: cfg.departAt, reason: res.reason, options }] as const;
    }),
  );

  return Object.fromEntries(entries) as Record<ScenarioId, HeroScenario>;
}
