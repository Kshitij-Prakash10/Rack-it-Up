import { z } from "zod";
import { HHMM, type Itinerary } from "@/lib/schemas";

export const RescueSettings = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("delay"), minutes: z.number().int().min(1).max(720) }),
  z.object({ kind: z.literal("arrival"), time: HHMM }),
  z.object({ kind: z.literal("finish"), time: HHMM }),
]);
export type RescueSettings = z.infer<typeof RescueSettings>;

export interface RescueChange {
  id: string;
  title: string;
  fromDay: number;
  toDay: number | null;
  reason: "window" | "route" | "protected";
}

export type RescueResult =
  | { status: "conflict"; reason: "window" | "route" | "protected"; titles: string[] }
  | {
      status: "ready";
      itinerary: Itinerary;
      changes: RescueChange[];
      retained: number;
      protectedCount: number;
      arrival: string | null;
      reason: RescueSettings["kind"];
    };
