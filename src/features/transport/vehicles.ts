import { z } from "zod";
import { TransportRequest, type Mode, type TransportOption } from "@/lib/schemas";
import { shiftTime } from "./departures";
import { compareLeg, resolveEndpoint } from "./index";
import { AIRPORT_CAB_SURCHARGE_INR, costMid, vehiclesFor } from "./scorer";
import { getTariffs, hasTariffs } from "@/lib/seed/load";
import { cabSurge } from "./fares";
import { inWindow, isNight, toMinutes } from "./time";

/** Cheapest way to make a trip with each kind of vehicle, and a check on a quoted fare. Never calls the LLM. */

const VEHICLES: readonly Mode[] = ["walk", "bus", "metro", "auto", "cab"];
/** A cheaper hour is only worth mentioning above this; smaller gaps are within the noise of the estimates. */
const MIN_INR_SAVED = 10;

export interface VehicleFare {
  vehicle: Mode;
  /** null when our data has no such ride for this trip */
  ride: {
    label: string;
    costMinInr: number;
    costMaxInr: number;
    costEstimated: boolean;
    perHeadMinInr: number;
    perHeadMaxInr: number;
    minutes: number;
    co2g: number;
  } | null;
  available: boolean;
  /** why a ride we know about isn't suggested at this time */
  reason: string | null;
  /** nearest hour of the day when this vehicle costs clearly less */
  cheaperAt: { at: string; inrSaved: number } | null;
}

export interface VehicleFares {
  partySize: number;
  /** available first, then by fare */
  vehicles: VehicleFare[];
  /** Among paid rides: walking is free, so it would always win. */
  cheapest: Mode | null;
  fastest: Mode | null;
}

/** The vehicle an option is named after; the rest of it is getting to and from the stop. */
export function mainVehicle(o: Pick<TransportOption, "id">): Mode {
  return o.id === "airport_bus" ? "bus" : (o.id as Mode);
}

function cheapestOf(options: TransportOption[], vehicle: Mode): TransportOption | null {
  const own = options.filter((o) => mainVehicle(o) === vehicle);
  return own.sort((a, b) => Number(a.excluded) - Number(b.excluded) || costMid(a) - costMid(b) || a.minutes - b.minutes)[0] ?? null;
}

/** Pure: one row per vehicle. `byHour` holds the same trip at other times of day. */
export function vehicleFares(
  now: TransportOption[],
  byHour: Array<{ at: string; options: TransportOption[] }>,
  at: string,
  partySize: number,
): VehicleFares {
  const gap = (t: string) => {
    const d = Math.abs(toMinutes(t) - toMinutes(at));
    return Math.min(d, 1440 - d);
  };
  const rows = VEHICLES.map((vehicle): VehicleFare & { mid: number } => {
    const o = cheapestOf(now, vehicle);
    if (!o) return { vehicle, ride: null, available: false, reason: null, cheaperAt: null, mid: Infinity };
    const hours = byHour
      .flatMap((h) => {
        const other = cheapestOf(h.options, vehicle);
        return other && !other.excluded ? [{ at: h.at, inrSaved: Math.round(costMid(o) - costMid(other)) }] : [];
      })
      .filter((h) => h.inrSaved >= MIN_INR_SAVED)
      .sort((a, b) => b.inrSaved - a.inrSaved);
    // Of the hours that are about as cheap as the cheapest, the one closest to the chosen time.
    const best = hours.filter((h) => hours[0].inrSaved - h.inrSaved < MIN_INR_SAVED).sort((a, b) => gap(a.at) - gap(b.at))[0];
    return {
      vehicle,
      ride: {
        label: o.label,
        costMinInr: o.costMinInr,
        costMaxInr: o.costMaxInr,
        costEstimated: o.costEstimated,
        perHeadMinInr: Math.ceil(o.costMinInr / partySize),
        perHeadMaxInr: Math.ceil(o.costMaxInr / partySize),
        minutes: o.minutes,
        co2g: o.co2g,
      },
      available: !o.excluded,
      reason: o.excludedReason,
      cheaperAt: o.excluded ? null : (best ?? null),
      mid: costMid(o),
    };
  });
  const usable = rows.filter((r) => r.available);
  const least = (list: typeof rows, by: (r: (typeof rows)[number]) => number) => [...list].sort((a, b) => by(a) - by(b))[0]?.vehicle ?? null;
  return {
    partySize,
    vehicles: [...rows]
      .sort((a, b) => Number(b.available) - Number(a.available) || a.mid - b.mid || 0)
      .map(({ vehicle, ride, available, reason, cheaperAt }) => ({ vehicle, ride, available, reason, cheaperAt })),
    cheapest: least(usable.filter((r) => r.vehicle !== "walk"), (r) => r.mid),
    fastest: least(usable, (r) => r.ride?.minutes ?? Infinity),
  };
}

export async function cheapestByVehicle(req: TransportRequest, opts: { network?: boolean } = {}): Promise<VehicleFares> {
  // Rain changes the ranking, not the fare, so the forecast isn't needed here.
  const at = async (departAt: string) => (await compareLeg({ ...req, departAt, rainCheck: false }, { network: opts.network })).options;
  // The chosen time goes first: it fills the route cache (or trips its cool-down) for the rest.
  const now = await at(req.departAt);
  const hours = Array.from({ length: 23 }, (_, i) => shiftTime(req.departAt, (i + 1) * 60))
    .filter((h) => toMinutes(h) >= 6 * 60 && toMinutes(h) <= 23 * 60)
    // Night rules on: don't talk anyone into waiting until after dark.
    .filter((h) => req.safety !== "high" || !isNight(req.city, h));
  const byHour = await Promise.all(hours.map(async (h) => ({ at: h, options: await at(h) })));
  return vehicleFares(now, byHour, req.departAt, req.partySize);
}

// ---------- fare check ----------

export const FareCheckRequest = TransportRequest.extend({
  vehicle: z.enum(["auto", "cab"]),
  quotedInr: z.number().int().min(1).max(20000),
});
export type FareCheckRequest = z.infer<typeof FareCheckRequest>;

export interface FareCheck {
  vehicle: "auto" | "cab";
  quotedInr: number;
  expectedMinInr: number;
  expectedMaxInr: number;
  verdict: "below" | "fair" | "above" | "far_above";
  /** rupees over the top of the expected range; 0 when not above it */
  overInr: number;
  model?: FareModel;
}

type FareRate = number | [number, number];
interface FareModel {
  sources: string[];
  distanceKm: number;
  vehicles: number;
  base: FareRate;
  perKm: FareRate;
  factor: number;
  estimated: boolean;
  meterDistanceKm?: number;
  perMin?: FareRate;
  rideMinutes?: number;
  airportSurchargeInr?: number;
}

/** A meter fare is one number, but distance and waiting vary, so allow some room around it. Design choice. */
const METER_ROOM = { low: 0.9, high: 1.15 };
/** Beyond this much over the top of the range, the quote is far above it. Design choice. */
const FAR_ABOVE = 1.4;

/** Pure: where a quoted fare sits against our estimate for the same vehicle. */
export function checkFare(option: Pick<TransportOption, "costMinInr" | "costMaxInr">, vehicle: "auto" | "cab", quotedInr: number): FareCheck {
  const meter = vehicle === "auto";
  const expectedMinInr = Math.round(option.costMinInr * (meter ? METER_ROOM.low : 1));
  const expectedMaxInr = Math.round(option.costMaxInr * (meter ? METER_ROOM.high : 1));
  const verdict =
    quotedInr < expectedMinInr ? "below" : quotedInr <= expectedMaxInr ? "fair" : quotedInr <= expectedMaxInr * FAR_ABOVE ? "above" : "far_above";
  return { vehicle, quotedInr, expectedMinInr, expectedMaxInr, verdict, overInr: Math.max(0, quotedInr - expectedMaxInr) };
}

/** null when this vehicle isn't offered on this trip. */
export async function fareCheck(req: FareCheckRequest, opts: { network?: boolean } = {}): Promise<FareCheck | null> {
  const { vehicle, quotedInr, ...leg } = req;
  const { options, routingSource } = await compareLeg({ ...leg, rainCheck: false }, { network: opts.network });
  const option = cheapestOf(options, vehicle);
  const segment = option?.segments.find((s) => s.mode === vehicle);
  if (!option || !segment) return null;

  const tariffs = getTariffs(req.city);
  const airport = resolveEndpoint(leg, "from").landmark?.kind === "airport" || resolveEndpoint(leg, "to").landmark?.kind === "airport";
  const model: FareModel = {
    sources: option.sources,
    distanceKm: segment.km,
    vehicles: vehiclesFor(tariffs, vehicle, leg.partySize),
    estimated: option.costEstimated || routingSource === "haversine" || !hasTariffs(req.city),
    ...(vehicle === "auto" ? {
      base: tariffs.auto.baseFareInr,
      meterDistanceKm: tariffs.auto.baseKm,
      perKm: tariffs.auto.perKmInr,
      factor: inWindow(req.departAt, tariffs.auto.night) ? tariffs.auto.night.multiplier : 1,
    } : {
      base: tariffs.cab.baseInr,
      perKm: tariffs.cab.perKmInr,
      factor: cabSurge(tariffs, req.departAt, option.trafficMultiplier),
      perMin: tariffs.cab.perMinInr,
      rideMinutes: Math.max(0, Math.round(segment.minutes - tariffs.cab.pickupWaitMin)),
      airportSurchargeInr: airport ? AIRPORT_CAB_SURCHARGE_INR : undefined,
    }),
  };
  return { ...checkFare(option, vehicle, quotedInr), model };
}
