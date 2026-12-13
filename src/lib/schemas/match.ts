import { z } from "zod";
import { City, HHMM, TravelStyle } from "./enums";

export const AgeBand = z.enum(["18-21", "22-25", "26-30", "31+"]);
export const Gender = z.enum(["woman", "man", "nonbinary"]);
export const Vehicle = z.enum(["auto", "cab"]);

/** Seeded fictional profile (data/seed/<city>/profiles.json). Time-of-day only, no dates. */
export const Profile = z.object({
  id: z.string(),
  firstName: z.string(),
  college: z.string(),
  city: City,
  ageBand: AgeBand,
  gender: Gender,
  sameGenderOnly: z.boolean(),
  interests: z.array(z.string()),
  dailyBudgetInr: z.number().int().nullable(),
  style: TravelStyle.nullable(),
  fromLandmarkId: z.string(),
  toLandmarkId: z.string(),
  departAt: HHMM,
  discoverable: z.boolean(),
  isDemo: z.literal(true),
});

export const MatchUser = z.object({
  ageBand: AgeBand,
  gender: Gender,
  sameGenderOnly: z.boolean(),
  interests: z.array(z.string()).max(10),
  dailyBudgetInr: z.number().int().nullable(),
  style: TravelStyle.nullable(),
});

export const MatchRequest = z.object({
  city: City,
  fromLandmarkId: z.string(),
  toLandmarkId: z.string(),
  departAt: HHMM,
  windowMinutes: z.number().int().min(5).max(120).default(20),
  user: MatchUser,
  vehicle: Vehicle.default("cab"),
});

export const Companion = z.object({
  profileId: z.string(),
  firstName: z.string(),
  college: z.string(),
  departAt: HHMM,
  minutesApart: z.number().int(),
  score: z.number(),
  components: z.object({ interests: z.number(), timeOverlap: z.number(), budget: z.number(), style: z.number() }),
  sharedInterests: z.array(z.string()),
  why: z.string(),
  whySource: z.enum(["llm", "template"]),
});

export const Split = z.object({
  vehicle: Vehicle,
  riders: z.number().int(),
  totalFareMinInr: z.number().int(),
  totalFareMaxInr: z.number().int(),
  perHeadMinInr: z.number().int(),
  perHeadMaxInr: z.number().int(),
  bestSoloOptionLabel: z.string(),
  bestSoloInr: z.number().int(),
  cheaperThanSolo: z.boolean(),
});

export const MatchResponse = z.object({
  companions: z.array(Companion),
  split: Split,
  demoData: z.literal(true),
});

export type AgeBand = z.infer<typeof AgeBand>;
export type Gender = z.infer<typeof Gender>;
export type Vehicle = z.infer<typeof Vehicle>;
export type Profile = z.infer<typeof Profile>;
export type MatchUser = z.infer<typeof MatchUser>;
export type MatchRequest = z.infer<typeof MatchRequest>;
export type MatchRequestInput = z.input<typeof MatchRequest>;
export type Companion = z.infer<typeof Companion>;
export type Split = z.infer<typeof Split>;
export type MatchResponse = z.infer<typeof MatchResponse>;
