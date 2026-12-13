import { z } from "zod";
import { City, HHMM, Mode, Preference, Source, TimeSlot } from "./enums";
import { Constraints } from "./constraints";

export const ItemKind = z.enum(["visit", "food", "stay", "transit"]);

export const ItineraryItem = z.object({
  id: z.string(),
  day: z.number().int().min(1),
  order: z.number().int(),
  timeSlot: TimeSlot,
  title: z.string(),
  placeLandmarkId: z.string().nullable(),
  kind: ItemKind,
  estCostInr: z.number().int().nullable(),
  costEstimated: z.boolean(),
  note: z.string().nullable(),
});

/** What the LLM is asked to return (code sets id/costEstimated afterwards). */
export const LlmItineraryItem = z.object({
  day: z.number().int(),
  order: z.number().int(),
  timeSlot: TimeSlot,
  title: z.string(),
  placeLandmarkId: z.string().nullable(),
  kind: ItemKind,
  estCostInr: z.number().nullable(),
  note: z.string().nullable(),
});
export const LlmItineraryDraft = z.object({ items: z.array(LlmItineraryItem) });

export const Leg = z.object({
  id: z.string(),
  day: z.number().int(),
  fromLandmarkId: z.string(),
  toLandmarkId: z.string(),
  departAt: HHMM,
  chosenMode: Mode,
  /** label of the chosen transport option, e.g. "Metro + walk" */
  chosenOptionId: z.string(),
  chosenLabel: z.string(),
  costInr: z.number().int(),
  minutes: z.number().int(),
  co2g: z.number().int(),
});

export const Itinerary = z.object({
  city: City,
  days: z.number().int(),
  budgetInr: z.number().int().nullable(),
  items: z.array(ItineraryItem),
  legs: z.array(Leg),
  totals: z.object({
    activitiesInr: z.number().int(),
    transportInr: z.number().int(),
    totalInr: z.number().int(),
    co2g: z.number().int(),
    /** CO2 if every leg were taken by cab (for the CO2 badge) */
    co2AllCabG: z.number().int(),
  }),
  withinBudget: z.boolean(),
  warnings: z.array(z.string()),
});

export const PlanRequest = z.object({ constraints: Constraints });
export const PlanResponse = z.object({ itinerary: Itinerary, source: Source });

export const RebudgetRequest = z.object({
  itinerary: Itinerary,
  newBudgetInr: z.number().int().min(0),
  preference: Preference.default("balanced"),
});
export const DiffEntry = z.object({
  legId: z.string(),
  day: z.number().int(),
  fromMode: Mode,
  toMode: Mode,
  fromLabel: z.string(),
  toLabel: z.string(),
  /** negative = saved */
  deltaInr: z.number().int(),
  deltaMinutes: z.number().int(),
  reason: z.string(),
});
export const RebudgetResponse = z.object({
  itinerary: Itinerary,
  diff: z.array(DiffEntry),
  savedInr: z.number().int(),
  feasible: z.boolean(),
});

export type ItineraryItem = z.infer<typeof ItineraryItem>;
export type LlmItineraryDraft = z.infer<typeof LlmItineraryDraft>;
export type Leg = z.infer<typeof Leg>;
export type Itinerary = z.infer<typeof Itinerary>;
export type PlanRequest = z.infer<typeof PlanRequest>;
export type PlanResponse = z.infer<typeof PlanResponse>;
export type RebudgetRequest = z.infer<typeof RebudgetRequest>;
export type DiffEntry = z.infer<typeof DiffEntry>;
export type RebudgetResponse = z.infer<typeof RebudgetResponse>;
