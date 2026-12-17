import { z } from "zod";
import { City } from "@/lib/schemas/enums";

/** What a browser may save to an account, and how two copies combine. Pure: shared by the API and the client. */

/** A trip is kept as the request that made it (the `#` part of a share link), and is planned again when opened. */
export const SavedTrip = z.object({
  hash: z.string().min(3).max(2000).startsWith("q="),
  city: City,
  days: z.number().int().min(1).max(7),
  totalInr: z.number().int().min(0).max(99_999_999),
  savedAt: z.number().int().min(0),
});
export type SavedTrip = z.infer<typeof SavedTrip>;

export const MAX_TRIPS = 20;
const short = z.string().max(120);

const SHAPES = {
  trips: z.array(SavedTrip).max(MAX_TRIPS),
  bucket: z.array(short).max(40),
  packing: z.object({ checked: z.array(short).max(300), config: z.object({
    stateId: short, month: z.number(), days: z.number(), activities: z.array(short).max(20), custom: z.array(short).max(12),
  }).partial() }).nullable(),
  home: short,
};
export type SavedKey = keyof typeof SHAPES;
export type SavedData = { [K in SavedKey]: z.infer<(typeof SHAPES)[K]> };

export const SAVED_KEYS = Object.keys(SHAPES) as SavedKey[];
/** Where each one lives in the browser. */
export const STORAGE_KEY: Record<SavedKey, string> = { trips: "sj_trips", bucket: "sj_bucket", packing: "sj_packing", home: "sj_home_city" };
export const EMPTY: SavedData = { trips: [], bucket: [], packing: null, home: "" };

export const SaveRequest = z.discriminatedUnion("key", [
  z.object({ key: z.literal("trips"), value: SHAPES.trips }),
  z.object({ key: z.literal("bucket"), value: SHAPES.bucket }),
  z.object({ key: z.literal("packing"), value: SHAPES.packing }),
  z.object({ key: z.literal("home"), value: SHAPES.home }),
]);

/** Reads stored values, replacing anything missing or malformed with its empty value. */
export function cleanSaved(raw: Partial<Record<SavedKey, unknown>>): SavedData {
  const pick = <K extends SavedKey>(key: K) => {
    const parsed = SHAPES[key].safeParse(raw[key]);
    return (parsed.success ? parsed.data : EMPTY[key]) as SavedData[K];
  };
  return { trips: pick("trips"), bucket: pick("bucket"), packing: pick("packing"), home: pick("home") };
}

/** Newest first, one per request. */
export function addTrip(trips: SavedTrip[], trip: SavedTrip): SavedTrip[] {
  return [trip, ...trips.filter((t) => t.hash !== trip.hash)].sort((a, b) => b.savedAt - a.savedAt).slice(0, MAX_TRIPS);
}

/** First sign-in on a browser: keep what the guest saved here as well as what the account has. The account wins a clash. */
export function mergeSaved(account: SavedData, device: SavedData): SavedData {
  return {
    trips: [...device.trips, ...account.trips].reduce(addTrip, [] as SavedTrip[]),
    bucket: [...new Set([...account.bucket, ...device.bucket])].slice(0, 40),
    packing: account.packing ?? device.packing,
    home: account.home || device.home,
  };
}
