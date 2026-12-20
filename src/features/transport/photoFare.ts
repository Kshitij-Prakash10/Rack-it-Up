import { z } from "zod";
import { TransportRequest } from "@/lib/schemas";
import sampleRead from "../../../data/fixtures/fare-photo-sample.json";
import { fareCheck, type FareCheck } from "./vehicles";

/**
 * What the model read off a photo of a meter, app quote, fare chart or ticket.
 * It copies printed numbers only; whether the fare is fair is decided in code.
 * Flat, all fields required, nullable (LLM schema rules).
 */
export const PhotoRead = z.object({
  readable: z.boolean(),
  kind: z.enum(["meter", "app_quote", "fare_chart", "ticket", "receipt", "other"]),
  vehicle: z.enum(["auto", "cab", "taxi", "bus", "metro", "other"]).nullable(),
  amountInr: z.number().int().min(0).max(100000).nullable(),
  distanceKm: z.number().min(0).max(1000).nullable(),
  text: z.string().max(160).nullable(),
});
export type PhotoRead = z.infer<typeof PhotoRead>;

export const PHOTO_SYSTEM = `You read photos that travellers in India take of a taxi or auto-rickshaw meter, a ride-app fare screen, a printed fare chart, a ticket or a receipt.
Rules:
- Copy what is printed. Never estimate, add up, convert or correct a number.
- amountInr: the fare to pay as a whole number of rupees (drop paise: "186.50" = 186); null if no single fare is shown.
- distanceKm: the distance printed on the meter or receipt; null if none.
- vehicle: "auto" for an auto-rickshaw meter or fare, "taxi" for a taxi meter, "cab" for a ride-app quote; null if unclear.
- kind: meter, app_quote, fare_chart, ticket, receipt or other.
- readable: false if the photo is too blurred or is not about a fare.
- text: up to 12 words describing what the photo shows, in English, no numbers; null if unreadable.`;

export const PhotoRequest = TransportRequest.extend({
  image: z.string().min(100).max(2_000_000),
  mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]),
});
export type PhotoRequest = z.infer<typeof PhotoRequest>;

/** SHA-256 of the bundled sample photo (public/samples/taxi-meter-sample.jpg). */
export const SAMPLE_DIGEST = sampleRead.sha256;

/** The saved reading of the bundled sample photo, used when no model can read images. */
export function sampleReading(digest: string): PhotoRead | null {
  return digest === SAMPLE_DIGEST ? PhotoRead.parse(sampleRead.read) : null;
}

/** The vehicle our fare check compares against: taxi meters are cabs. */
export function checkVehicle(read: PhotoRead): "auto" | "cab" | null {
  if (read.vehicle === "auto") return "auto";
  if (read.vehicle === "cab" || read.vehicle === "taxi") return "cab";
  return null;
}

export interface PhotoVerdict {
  read: PhotoRead;
  /** null when the photo had no usable fare, or this trip has no such ride */
  check: FareCheck | null;
  reason: "ok" | "unreadable" | "no_amount" | "not_a_ride" | "vehicle_unavailable";
  source: "live" | "sample";
  provider: string | null;
}

/** Pure decision after reading: compare the printed fare with our estimate for this trip. */
export async function verdictFor(
  read: PhotoRead,
  leg: z.infer<typeof TransportRequest>,
  meta: { source: "live" | "sample"; provider: string | null; network: boolean },
): Promise<PhotoVerdict> {
  const base = { read, source: meta.source, provider: meta.provider };
  if (!read.readable) return { ...base, check: null, reason: "unreadable" };
  if (read.amountInr === null || read.amountInr < 1) return { ...base, check: null, reason: "no_amount" };
  const vehicle = checkVehicle(read);
  if (!vehicle) return { ...base, check: null, reason: "not_a_ride" };
  const check = await fareCheck({ ...leg, vehicle, quotedInr: Math.min(20000, read.amountInr) }, { network: meta.network });
  return check ? { ...base, check, reason: "ok" } : { ...base, check: null, reason: "vehicle_unavailable" };
}
