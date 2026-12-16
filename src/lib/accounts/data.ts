import { z } from "zod";

const id = z.string().min(1).max(80);

/** A plan the user saved: enough to show it and re-run it (/plan?q=…), not the whole itinerary. */
export const SavedTrip = z.object({
  id: id,
  q: z.string().min(1).max(500),
  city: z.string().max(40),
  days: z.number().int().min(1).max(30),
  totalInr: z.number().int().min(0).max(10_000_000),
  budgetInr: z.number().int().min(0).max(10_000_000).nullable(),
  savedAt: z.number().int().min(0),
});
export type SavedTrip = z.infer<typeof SavedTrip>;

/** What a signed-in browser may store. Kept small: everything here also lives in localStorage. */
export const DataWrite = z.discriminatedUnion("key", [
  z.object({ key: z.literal("bucket"), value: z.array(id).max(40) }),
  z.object({ key: z.literal("visited"), value: z.array(id).max(36) }),
  z.object({
    key: z.literal("packing"),
    value: z.object({ checked: z.array(id).max(200), config: z.record(z.string().max(40), z.union([z.string().max(80), z.number(), z.boolean(), z.array(z.string().max(40)).max(12)])) }),
  }),
  z.object({ key: z.literal("quizBest"), value: z.number().int().min(0).max(1000) }),
  z.object({ key: z.literal("home"), value: z.string().max(40) }),
  z.object({ key: z.literal("trips"), value: z.array(SavedTrip).max(20) }),
]);
export type DataWrite = z.infer<typeof DataWrite>;
