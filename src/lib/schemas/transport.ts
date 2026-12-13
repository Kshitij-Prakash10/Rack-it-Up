import { z } from "zod";
import { City, HHMM, LatLon, Mode, Preference, SafetyPref } from "./enums";

export const TransportRequest = z.object({
  city: City,
  fromLandmarkId: z.string().nullable().default(null),
  toLandmarkId: z.string().nullable().default(null),
  from: LatLon.nullable().default(null),
  to: LatLon.nullable().default(null),
  departAt: HHMM,
  preference: Preference.default("balanced"),
  safety: SafetyPref.default("standard"),
  partySize: z.number().int().min(1).max(6).default(1),
  rainCheck: z.boolean().default(true),
});

export const Segment = z.object({ mode: Mode, km: z.number(), minutes: z.number() });

export const TransportOption = z.object({
  id: z.string(),
  label: z.string(),
  modes: z.array(Mode),
  segments: z.array(Segment),
  costMinInr: z.number().int(),
  costMaxInr: z.number().int(),
  costEstimated: z.boolean(),
  minutes: z.number().int(),
  minutesFreeFlow: z.number().int(),
  trafficMultiplier: z.number(),
  walkMeters: z.number().int(),
  co2g: z.number().int(),
  co2Estimated: z.boolean(),
  penalties: z.object({ nightWalk: z.number(), nightBus: z.number(), rain: z.number() }),
  /** lower is better */
  score: z.number(),
  rank: z.number().int(),
  excluded: z.boolean(),
  excludedReason: z.string().nullable(),
  sources: z.array(z.string()),
});

export const RoutingSource = z.enum(["osrm", "ors", "cache", "haversine"]);

export const TransportResponse = z.object({
  options: z.array(TransportOption),
  recommendedId: z.string(),
  reason: z.string(),
  reasonSource: z.enum(["llm", "template"]),
  facts: z.array(z.string()),
  routingSource: RoutingSource,
  weather: z.object({ precipProbability: z.number().nullable(), source: z.enum(["open-meteo", "none"]) }),
  estTrafficLabel: z.literal("est. traffic"),
});

export type TransportRequest = z.infer<typeof TransportRequest>;
export type TransportRequestInput = z.input<typeof TransportRequest>;
export type Segment = z.infer<typeof Segment>;
export type TransportOption = z.infer<typeof TransportOption>;
export type RoutingSource = z.infer<typeof RoutingSource>;
export type TransportResponse = z.infer<typeof TransportResponse>;
