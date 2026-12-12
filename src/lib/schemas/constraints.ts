import { z } from "zod";
import { City, HHMM, Language, Preference, SafetyPref, Source, TimeSlot } from "./enums";

export const ParseRequest = z.object({
  text: z.string().trim().min(1).max(500),
  city: City.nullable().default(null),
});

/** LLM-facing: flat, every field required, nullable instead of optional. */
export const Constraints = z.object({
  city: City,
  originText: z.string().nullable(),
  destinationText: z.string().nullable(),
  originLandmarkId: z.string().nullable(),
  destinationLandmarkId: z.string().nullable(),
  days: z.number().int().min(1).max(7),
  budgetInr: z.number().int().min(0).nullable(),
  partySize: z.number().int().min(1).max(6),
  departAt: HHMM.nullable(),
  timeSlot: TimeSlot.nullable(),
  preference: Preference,
  safety: SafetyPref,
  language: Language,
  interests: z.array(z.string()).max(6),
  womenOnlyCompanions: z.boolean(),
});

export const ParseResponse = z.object({
  constraints: Constraints,
  source: Source,
  provider: z.string().nullable(),
});

export type ParseRequest = z.infer<typeof ParseRequest>;
export type Constraints = z.infer<typeof Constraints>;
export type ParseResponse = z.infer<typeof ParseResponse>;
