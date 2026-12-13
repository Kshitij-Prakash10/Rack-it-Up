import { z } from "zod";
import { City, HHMM, TimeSlot } from "@/lib/schemas";

/** Seed-file schemas (owner C). Validated at load and in seed.test.ts. */

export const LandmarkKind = z.enum(["airport", "station", "bus_stand", "hostel_area", "attraction", "food", "market", "area", "park"]);

export const Landmark = z.object({
  id: z.string().regex(/^[a-z0-9_]+$/),
  name: z.string().min(1),
  aliases: z.array(z.string().min(1).refine((s) => s === s.toLowerCase(), "aliases must be lowercase")),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  area: z.string(),
  kind: LandmarkKind,
  publicPickup: z.boolean(),
  metroStation: z.string().nullable(),
  metroAccessKm: z.number().min(0).nullable(),
});

export const Place = z.object({
  id: z.string(),
  landmarkId: z.string(),
  name: z.string(),
  kind: z.enum(["visit", "food", "stay"]),
  interests: z.array(z.string()),
  costInr: z.number().int().min(0),
  costEstimated: z.boolean(),
  durationMin: z.number().int().positive(),
  bestSlots: z.array(TimeSlot),
});

const Confidence = z.enum(["official", "reported", "estimate", "low"]);
const Window = z.object({ from: HHMM, to: HHMM });
const Band = z.tuple([z.number(), z.number()]);
const Co2Factor = z.object({ value: z.number().min(0), estimated: z.boolean(), sourceIds: z.array(z.string()) });

export const Tariffs = z.object({
  city: City,
  accessed: z.string(),
  bikeTaxiAllowed: z.boolean(),
  bikeTaxiNote: z.string(),
  detourFactor: z.number().min(1).max(2),
  nightPenaltyWindow: Window,
  auto: z.object({
    baseFareInr: z.number().positive(),
    baseKm: z.number().positive(),
    perKmInr: z.number().positive(),
    night: Window.extend({ multiplier: z.number().min(1) }),
    maxPassengers: z.number().int().positive(),
    estimated: z.boolean(),
    confidence: Confidence,
    sourceIds: z.array(z.string()),
    note: z.string(),
  }),
  metro: z.object({
    activeTable: z.string(),
    slabs: z.array(z.object({ maxKm: z.number().positive().nullable(), fareInr: z.number().int().positive(), estimated: z.boolean() })).min(1),
    inVehicleKmh: z.number().positive(),
    waitMinDay: z.number(),
    waitMinNight: z.number(),
    serviceHours: Window,
    routeFactor: z.number().min(1),
    minUsefulKm: z.number(),
    walkAccessMaxKm: z.number(),
    estimated: z.boolean(),
    confidence: Confidence,
    sourceIds: z.array(z.string()),
    note: z.string(),
  }),
  bus: z.object({
    baseFareInr: z.number().positive(),
    baseKm: z.number().positive(),
    perKmInr: z.number().positive(),
    capInr: z.number().positive(),
    accessWalkKm: z.number().min(0),
    freeFlowKmh: z.number().positive(),
    waitMinDay: z.number(),
    waitMinNight: z.number(),
    nightPenalty: z.number().min(0).max(1),
    estimated: z.boolean(),
    confidence: Confidence,
    sourceIds: z.array(z.string()),
    note: z.string(),
  }),
  airportBus: z.object({
    name: z.string(),
    perKmInr: z.number().positive(),
    minInr: z.number().positive(),
    maxInr: z.number().positive(),
    freeFlowKmh: z.number().positive(),
    waitMinDay: z.number(),
    waitMinNight: z.number(),
    nightPenalty: z.number().min(0).max(1),
    defaultLastMileKm: z.number().min(0),
    dropPoints: z.record(z.string(), z.object({ stop: z.string(), lastMileKm: z.number().min(0) })),
    estimated: z.boolean(),
    confidence: Confidence,
    sourceIds: z.array(z.string()),
    note: z.string(),
  }),
  cab: z.object({
    vehicle: z.string(),
    baseInr: Band,
    perKmInr: Band,
    perMinInr: Band,
    surge: z.object({ min: z.number(), max: z.number().max(2), peakAndNight: z.number().max(2), offPeak: z.number().max(2) }),
    pickupWaitMin: z.number(),
    maxPassengers: z.number().int().positive(),
    estimated: z.boolean(),
    confidence: Confidence,
    sourceIds: z.array(z.string()),
    note: z.string(),
  }),
  speeds: z.object({
    walkKmh: z.number().positive(),
    carFreeFlow: z.object({ baseKmh: z.number().positive(), perKmKmh: z.number().min(0), maxKmh: z.number().positive() }),
    autoSpeedFactor: z.number().positive().max(1),
    autoMaxKmh: z.number().positive(),
    autoHailWaitMin: z.number().min(0),
    estimated: z.boolean(),
    sourceIds: z.array(z.string()),
    note: z.string(),
  }),
  traffic: z.object({
    label: z.literal("est. traffic"),
    slots: z.record(TimeSlot, Window.extend({ multiplier: z.number().min(1) })),
    estimated: z.boolean(),
    sourceIds: z.array(z.string()),
    note: z.string(),
  }),
  co2: z.object({
    unit: z.literal("gCO2_per_pkm"),
    factors: z.object({ walk: Co2Factor, bus: Co2Factor, auto: Co2Factor, cab: Co2Factor, metro: Co2Factor, two_wheeler: Co2Factor }),
    note: z.string(),
  }),
  sources: z.array(z.object({ id: z.string(), title: z.string(), publisher: z.string(), url: z.url().nullable() })),
});

export const RouteCache = z.object({
  note: z.string(),
  routes: z.record(z.string(), z.object({ km: z.number().positive(), minutes: z.number().positive() })),
});

export type LandmarkKind = z.infer<typeof LandmarkKind>;
export type Landmark = z.infer<typeof Landmark>;
export type Place = z.infer<typeof Place>;
export type Tariffs = z.infer<typeof Tariffs>;
export type RouteCache = z.infer<typeof RouteCache>;
