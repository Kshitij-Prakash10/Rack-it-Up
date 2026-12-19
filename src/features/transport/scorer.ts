import type { City, Mode, Preference, SafetyPref, Segment, TransportOption } from "@/lib/schemas";
import { haversineKm } from "@/lib/geo/haversine";
import { getTariffs, hasTariffs, type Landmark, type Tariffs } from "@/lib/seed/load";
import { autoAvailable, metroAvailable } from "./availability";
import { segmentCo2g } from "./co2";
import { airportBusFare, autoFare, busFare, cabFare, cabSurge, metroFare } from "./fares";
import { inWindow, isNight, maxTrafficMultiplier, roadMinutes, trafficMultiplier, walkMinutes } from "./time";

/**
 * Deterministic transport scorer (ARCHITECTURE §4). Pure: no I/O — routing
 * and weather are resolved by the caller and passed in.
 */

export interface Endpoint {
  lat: number;
  lon: number;
  /** seeded landmark (or the nearest one within ~500 m for raw coordinates) */
  landmark: Landmark | null;
}

export interface LegContext {
  city: City;
  departAt: string;
  preference: Preference;
  safety: SafetyPref;
  partySize: number;
  from: Endpoint;
  to: Endpoint;
  /** driving route */
  road: { km: number; minutesFreeFlow: number };
  /** walking distance (≤ road km) */
  walkKm: number;
  precipProbability: number | null;
}

export interface Weights {
  cost: number;
  time: number;
  co2: number;
  walk: number;
  traffic: number;
  safety: number;
}

/** Design choice (ARCHITECTURE §4.2) — tune with tests, document changes. */
export const WEIGHTS: Record<Preference, Weights> = {
  balanced: { cost: 0.35, time: 0.3, co2: 0.1, walk: 0.1, traffic: 0.05, safety: 0.1 },
  cheapest: { cost: 0.6, time: 0.15, co2: 0.05, walk: 0.05, traffic: 0.05, safety: 0.1 },
  fastest: { cost: 0.1, time: 0.6, co2: 0.05, walk: 0.1, traffic: 0.05, safety: 0.1 },
  greenest: { cost: 0.2, time: 0.2, co2: 0.4, walk: 0.05, traffic: 0.05, safety: 0.1 },
  safest: { cost: 0.2, time: 0.2, co2: 0.05, walk: 0.15, traffic: 0.05, safety: 0.35 },
};

export const WALK_ONLY_MAX_KM = 3;
const WALK_ONLY_OMIT_KM = 10;
const NIGHT_WALK_SEGMENT_M = 500;
const RAIN_THRESHOLD = 60;
const RAIN_PENALTY = 0.2;
const LAST_MILE_WALK_MAX_KM = 0.8;
const MIN_BUS_KM = 1.5;
const AUTO_MAX_KM = 20;
const HIGH_SAFETY_CITY_BUS_MULTIPLIER = 2;
// Assumption: ordinary city buses; airport buses are modelled separately and run all night.
const CITY_BUS_HOURS = { from: "05:00", to: "23:30" };
export const AIRPORT_CAB_SURCHARGE_INR = 200; // Estimated toll and pickup fee, needs check.

/** Weights for this leg: safety ×2 at night, then renormalized to sum 1. */
export function effectiveWeights(ctx: Pick<LegContext, "city" | "departAt" | "preference" | "safety">): Weights {
  const base = WEIGHTS[ctx.preference] ?? WEIGHTS.balanced;
  const boost = isNight(ctx.city, ctx.departAt) ? 2 : 1;
  const w = { ...base, safety: base.safety * boost };
  const sum = w.cost + w.time + w.co2 + w.walk + w.traffic + w.safety;
  return { cost: w.cost / sum, time: w.time / sum, co2: w.co2 / sum, walk: w.walk / sum, traffic: w.traffic / sum, safety: w.safety / sum };
}

// ---------- option building ----------

/**
 * How one segment's fare and time were worked out: the tariff inputs the fare
 * functions used, captured where the segment is priced so the
 * "How we calculated this" panel shows exactly the numbers that were ranked.
 */
export type SegCalc =
  | { kind: "walk"; kmh: number }
  | { kind: "auto"; baseInr: number; baseKm: number; perKmInr: number; night: { multiplier: number; from: string; to: string } | null; perVehicleInr: number; vehicles: number; waitMin: number }
  | { kind: "metro"; slabMaxKm: number | null; fareInr: number; people: number; waitMin: number; kmh: number }
  | { kind: "bus"; baseInr: number; baseKm: number; perKmInr: number; capInr: number; perPersonInr: number; people: number; waitMin: number; kmh: number }
  | { kind: "airport_bus"; perKmInr: number; minInr: number; maxInr: number; perPersonInr: number; people: number; waitMin: number; kmh: number }
  | {
      kind: "cab";
      baseInr: [number, number];
      perKmInr: [number, number];
      perMinInr: [number, number];
      rideMin: number;
      surge: number;
      surgeCap: number;
      feeInr: number;
      lowInr: number;
      highInr: number;
      vehicles: number;
      waitMin: number;
    };

export interface SegDraft {
  mode: Mode;
  km: number;
  minutes: number;
  minutesFreeFlow: number;
  costMin: number;
  costMax: number;
  costEstimated: boolean;
  road: boolean;
  calc: SegCalc;
}

export interface Draft {
  id: string;
  label: string;
  segs: SegDraft[];
  sources: string[];
  nightBus: number;
  excludedReason: string | null;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export function vehiclesFor(t: Tariffs, mode: Mode, party: number): number {
  if (mode === "auto") return Math.ceil(party / t.auto.maxPassengers);
  if (mode === "cab") return Math.ceil(party / t.cab.maxPassengers);
  return party;
}

function makeLabel(main: string, segs: SegDraft[], mainMode: Mode): string {
  const extras: string[] = [];
  for (const s of segs) if (s.mode !== mainMode && !extras.includes(s.mode)) extras.push(s.mode);
  return [main, ...extras].join(" + ");
}

function walkSeg(t: Tariffs, km: number): SegDraft {
  const m = walkMinutes(t, km);
  return { mode: "walk", km, minutes: m, minutesFreeFlow: m, costMin: 0, costMax: 0, costEstimated: false, road: false, calc: { kind: "walk", kmh: t.speeds.walkKmh } };
}

function autoSeg(t: Tariffs, ctx: LegContext, km: number, carFreeFlowMin: number, mult: number, withHailWait = true): SegDraft {
  const wait = withHailWait ? t.speeds.autoHailWaitMin : 0;
  const perVehicle = autoFare(t, km, ctx.departAt);
  const vehicles = vehiclesFor(t, "auto", ctx.partySize);
  const fare = perVehicle * vehicles;
  const a = t.auto;
  const night = inWindow(ctx.departAt, a.night) ? { multiplier: a.night.multiplier, from: a.night.from, to: a.night.to } : null;
  return {
    mode: "auto",
    km,
    minutes: wait + roadMinutes(t, "auto", km, carFreeFlowMin, mult),
    minutesFreeFlow: wait + roadMinutes(t, "auto", km, carFreeFlowMin, 1),
    costMin: fare,
    costMax: fare,
    costEstimated: t.auto.estimated,
    road: true,
    calc: { kind: "auto", baseInr: a.baseFareInr, baseKm: a.baseKm, perKmInr: a.perKmInr, night, perVehicleInr: perVehicle, vehicles, waitMin: wait },
  };
}

function cabCalc(t: Tariffs, ctx: LegContext, band: { minInr: number; maxInr: number }, rideMin: number, mult: number, feeInr: number, vehicles: number): SegCalc {
  const c = t.cab;
  return {
    kind: "cab",
    baseInr: [c.baseInr[0], c.baseInr[1]],
    perKmInr: [c.perKmInr[0], c.perKmInr[1]],
    perMinInr: [c.perMinInr[0], c.perMinInr[1]],
    rideMin,
    surge: cabSurge(t, ctx.departAt, mult),
    surgeCap: c.surge.max,
    feeInr,
    lowInr: band.minInr + feeInr,
    highInr: band.maxInr + feeInr,
    vehicles,
    waitMin: c.pickupWaitMin,
  };
}

function cabSeg(t: Tariffs, ctx: LegContext, km: number, carFreeFlowMin: number, mult: number): SegDraft {
  const rideMin = carFreeFlowMin * mult;
  const band = cabFare(t, km, ctx.departAt, rideMin, mult);
  const vehicles = vehiclesFor(t, "cab", ctx.partySize);
  return {
    mode: "cab",
    km,
    minutes: t.cab.pickupWaitMin + rideMin,
    minutesFreeFlow: t.cab.pickupWaitMin + carFreeFlowMin,
    costMin: band.minInr * vehicles,
    costMax: band.maxInr * vehicles,
    costEstimated: true,
    road: true,
    calc: cabCalc(t, ctx, band, rideMin, mult, 0, vehicles),
  };
}

/**
 * Access/egress between a landmark and its metro station or bus stop: walk if
 * short, else auto — or a cab where the city has no autos.
 */
function accessSeg(t: Tariffs, ctx: LegContext, km: number, walkMaxKm: number, mult: number): SegDraft | null {
  if (km <= 0.05) return null;
  if (km <= walkMaxKm) return walkSeg(t, km);
  const freeFlow = (km / Math.min(t.speeds.carFreeFlow.baseKmh, t.speeds.autoMaxKmh)) * 60;
  return autoAvailable(ctx.city) ? autoSeg(t, ctx, km, freeFlow, mult) : cabSeg(t, ctx, km, freeFlow, mult);
}

function isAirport(e: Endpoint) {
  return e.landmark?.kind === "airport";
}

/** Every candidate option as unrounded drafts (exported for the explanation panel). */
export function buildDrafts(ctx: LegContext): Draft[] {
  const t = getTariffs(ctx.city);
  const mult = trafficMultiplier(ctx.city, ctx.departAt);
  const night = isNight(ctx.city, ctx.departAt);
  const roadKm = Math.max(0, ctx.road.km);
  const carFree = Math.max(0, ctx.road.minutesFreeFlow);
  const party = Math.max(1, ctx.partySize);
  const drafts: Draft[] = [];
  const airportLeg = isAirport(ctx.from) || isAirport(ctx.to);

  // Walk
  const walkKm = Math.max(0, Math.min(ctx.walkKm, roadKm || ctx.walkKm));
  if (walkKm <= WALK_ONLY_OMIT_KM) {
    drafts.push({
      id: "walk",
      label: "Walk",
      segs: [walkSeg(t, walkKm)],
      sources: [],
      nightBus: 0,
      excludedReason: walkKm > WALK_ONLY_MAX_KM ? `Walk is ${r1(walkKm)} km — over the ${WALK_ONLY_MAX_KM} km walking limit` : null,
    });
  }
  if (roadKm < 0.05) return drafts;

  // Metro (+ walk/auto access & egress)
  const fl = ctx.from.landmark;
  const tl = ctx.to.landmark;
  if (metroAvailable(t) && fl?.metroStation && tl?.metroStation && fl.metroAccessKm !== null && tl.metroAccessKm !== null && fl.metroStation !== tl.metroStation) {
    const m = t.metro;
    const inVehicleKm = haversineKm(ctx.from, ctx.to) * m.routeFactor;
    if (inVehicleKm >= m.minUsefulKm) {
      const segs: SegDraft[] = [];
      const access = accessSeg(t, ctx, fl.metroAccessKm, m.walkAccessMaxKm, mult);
      if (access) segs.push(access);
      const fare = metroFare(t, inVehicleKm);
      const rideMin = (night ? m.waitMinNight : m.waitMinDay) + (inVehicleKm / m.inVehicleKmh) * 60;
      segs.push({
        mode: "metro",
        km: inVehicleKm,
        minutes: rideMin,
        minutesFreeFlow: rideMin,
        costMin: fare.fareInr * party,
        costMax: fare.fareInr * party,
        costEstimated: fare.estimated,
        road: false,
        calc: { kind: "metro", slabMaxKm: fare.slabMaxKm, fareInr: fare.fareInr, people: party, waitMin: night ? m.waitMinNight : m.waitMinDay, kmh: m.inVehicleKmh },
      });
      const egress = accessSeg(t, ctx, tl.metroAccessKm, m.walkAccessMaxKm, mult);
      if (egress) segs.push(egress);
      const running = inWindow(ctx.departAt, m.serviceHours);
      drafts.push({
        id: "metro",
        label: makeLabel("Metro", segs, "metro"),
        segs,
        sources: m.sourceIds,
        nightBus: 0,
        excludedReason: running ? null : `Metro not running at ${ctx.departAt} (approx. service ${m.serviceHours.from}–${m.serviceHours.to})`,
      });
    }
  }

  if (airportLeg) {
    // Airport bus (Vayu Vajra) + last mile
    const a = t.airportBus;
    const other = isAirport(ctx.from) ? tl : fl;
    const lastMileKm = Math.min(other ? (a.dropPoints[other.id]?.lastMileKm ?? a.defaultLastMileKm) : a.defaultLastMileKm, roadKm * 0.3);
    const busKm = Math.max(roadKm - lastMileKm, roadKm * 0.7);
    const wait = night ? a.waitMinNight : a.waitMinDay;
    const busSeg: SegDraft = {
      mode: "bus",
      km: busKm,
      minutes: wait + (busKm / (a.freeFlowKmh / mult)) * 60,
      minutesFreeFlow: wait + (busKm / a.freeFlowKmh) * 60,
      costMin: airportBusFare(t, busKm) * party,
      costMax: airportBusFare(t, busKm) * party,
      costEstimated: a.estimated,
      road: true,
      calc: { kind: "airport_bus", perKmInr: a.perKmInr, minInr: a.minInr, maxInr: a.maxInr, perPersonInr: airportBusFare(t, busKm), people: party, waitMin: wait, kmh: a.freeFlowKmh / mult },
    };
    const last = accessSeg(t, ctx, lastMileKm, LAST_MILE_WALK_MAX_KM, mult);
    const segs = isAirport(ctx.from) ? [busSeg, ...(last ? [last] : [])] : [...(last ? [last] : []), busSeg];
    drafts.push({
      id: "airport_bus",
      label: makeLabel("Airport bus", segs, "bus"),
      segs,
      sources: [...a.sourceIds, ...(last?.mode === "auto" ? t.auto.sourceIds : last?.mode === "cab" ? t.cab.sourceIds : [])],
      nightBus: night ? a.nightPenalty : 0,
      excludedReason: null,
    });
  } else if (roadKm >= MIN_BUS_KM) {
    // City bus with short walks at both ends
    const b = t.bus;
    const wait = night ? b.waitMinNight : b.waitMinDay;
    const fare = busFare(t, roadKm) * party;
    const segs: SegDraft[] = [
      walkSeg(t, b.accessWalkKm),
      {
        mode: "bus",
        km: roadKm,
        minutes: wait + (roadKm / (b.freeFlowKmh / mult)) * 60,
        minutesFreeFlow: wait + (roadKm / b.freeFlowKmh) * 60,
        costMin: fare,
        costMax: fare,
        costEstimated: b.estimated,
        road: true,
        calc: { kind: "bus", baseInr: b.baseFareInr, baseKm: b.baseKm, perKmInr: b.perKmInr, capInr: b.capInr, perPersonInr: busFare(t, roadKm), people: party, waitMin: wait, kmh: b.freeFlowKmh / mult },
      },
      walkSeg(t, b.accessWalkKm),
    ];
    const nightBus = night ? b.nightPenalty : 0;
    const running = inWindow(ctx.departAt, CITY_BUS_HOURS);
    drafts.push({
      id: "bus", label: "Bus + walk", segs, sources: b.sourceIds,
      nightBus: nightBus * (ctx.safety === "high" ? HIGH_SAFETY_CITY_BUS_MULTIPLIER : 1),
      excludedReason: running ? null : `City bus not assumed to run at ${ctx.departAt} (assumed service ${CITY_BUS_HOURS.from}–${CITY_BUS_HOURS.to}; check locally)`,
    });
  }

  // Auto (meter) is offered for city legs where autos run. Airport bus last-mile auto is priced separately.
  if (!airportLeg && roadKm <= AUTO_MAX_KM && autoAvailable(ctx.city)) {
    drafts.push({
      id: "auto",
      label: t.auto.estimated || !hasTariffs(ctx.city) ? "Auto (meter, est.)" : "Auto (meter)",
      segs: [autoSeg(t, ctx, roadKm, carFree, mult)],
      sources: t.auto.sourceIds,
      nightBus: 0,
      excludedReason: null,
    });
  }

  // Cab (app aggregator band)
  const rideMin = carFree * mult;
  const vehicles = vehiclesFor(t, "cab", party);
  const band = cabFare(t, roadKm, ctx.departAt, rideMin, mult);
  const surcharge = airportLeg ? AIRPORT_CAB_SURCHARGE_INR : 0;
  drafts.push({
    id: "cab",
    label: "Cab (app)",
    segs: [
      {
        mode: "cab",
        km: roadKm,
        minutes: t.cab.pickupWaitMin + rideMin,
        minutesFreeFlow: t.cab.pickupWaitMin + carFree,
        costMin: (band.minInr + surcharge) * vehicles,
        costMax: (band.maxInr + surcharge) * vehicles,
        costEstimated: true,
        road: true,
        calc: cabCalc(t, ctx, band, rideMin, mult, surcharge, vehicles),
      },
    ],
    sources: t.cab.sourceIds,
    nightBus: 0,
    excludedReason: null,
  });

  return drafts;
}

export function finalize(ctx: LegContext, d: Draft): TransportOption {
  const t = getTariffs(ctx.city);
  const night = isNight(ctx.city, ctx.departAt);
  const mult = trafficMultiplier(ctx.city, ctx.departAt);
  const party = Math.max(1, ctx.partySize);
  const own = hasTariffs(ctx.city);

  const segments: Segment[] = d.segs.map((s) => ({ mode: s.mode, km: r1(s.km), minutes: Math.round(s.minutes) }));
  const walkSegs = d.segs.filter((s) => s.mode === "walk");
  const walkMeters = Math.round(walkSegs.reduce((a, s) => a + s.km, 0) * 1000);
  const longWalkMeters = walkSegs.filter((s) => s.km * 1000 > NIGHT_WALK_SEGMENT_M).reduce((a, s) => a + s.km * 1000, 0);
  const hasRoad = d.segs.some((s) => s.road);

  let co2 = 0;
  let co2Estimated = false;
  for (const s of d.segs) {
    co2 += segmentCo2g(ctx.city, s.mode, s.km, party, vehiclesFor(t, s.mode, party));
    if (s.mode !== "walk" && t.co2.factors[s.mode].estimated) co2Estimated = true;
  }

  const rainy = ctx.precipProbability !== null && ctx.precipProbability > RAIN_THRESHOLD;
  const rainExposed = d.segs.some((s) => s.mode === "auto") || d.id === "walk" || longWalkMeters > 0;

  const excludedReason = d.excludedReason ?? (night && ctx.safety === "high" && longWalkMeters > 0
    ? `A walk segment exceeds the ${NIGHT_WALK_SEGMENT_M} m limit after dark`
    : null);

  return {
    id: d.id,
    label: d.label,
    modes: d.segs.map((s) => s.mode).filter((m, i, arr) => arr.indexOf(m) === i),
    segments,
    costMinInr: Math.round(d.segs.reduce((a, s) => a + s.costMin, 0)),
    costMaxInr: Math.round(d.segs.reduce((a, s) => a + s.costMax, 0)),
    costEstimated: d.segs.some((s) => s.costEstimated) || (!own && d.segs.some((s) => s.costMax > 0)),
    minutes: Math.round(d.segs.reduce((a, s) => a + s.minutes, 0)),
    minutesFreeFlow: Math.round(d.segs.reduce((a, s) => a + s.minutesFreeFlow, 0)),
    trafficMultiplier: hasRoad ? mult : 1,
    walkMeters,
    co2g: Math.round(co2),
    co2Estimated,
    penalties: {
      nightWalk: night ? Math.min(1, longWalkMeters / 1000) : 0,
      nightBus: d.nightBus,
      rain: rainy && rainExposed ? RAIN_PENALTY : 0,
    },
    score: 0,
    rank: 0,
    excluded: excludedReason !== null,
    excludedReason,
    sources: d.sources,
  };
}

/** Build every candidate option for the leg (unscored). */
export function buildOptions(ctx: LegContext): TransportOption[] {
  return buildDrafts(ctx).map((d) => finalize(ctx, d));
}

// ---------- scoring ----------

export const costMid = (o: Pick<TransportOption, "costMinInr" | "costMaxInr">) => (o.costMinInr + o.costMaxInr) / 2;

/**
 * Smallest spread treated as a full 0→1 difference. Plain min-max blows a ₹10
 * or 3-minute gap up to the whole range on legs with few options; with these
 * floors a 900 m daytime walk isn't beaten by a ₹36 auto just because it's
 * 5 minutes slower. Design choice (ARCHITECTURE §4.2 "tune with tests").
 */
export const MIN_SPAN = { cost: 50, minutes: 20, co2g: 500, walkMeters: 1500 } as const;

/** Min-max normalizer over the given values (span floored at `minSpan`); 0 when all equal; never NaN; clamped to [0, 1]. */
export function normalizer(values: number[], minSpan = 0): (x: number) => number {
  const finite = values.filter(Number.isFinite);
  if (finite.length === 0) return () => 0;
  const min = Math.min(...finite);
  const max = Math.max(...finite);
  const span = max - min <= 1e-9 ? 0 : Math.max(max - min, minSpan);
  return (x) => {
    if (!Number.isFinite(x) || span <= 1e-9) return 0;
    return Math.min(1, Math.max(0, (x - min) / span));
  };
}

function trafficExposure(o: TransportOption, maxMult: number): number {
  if (o.trafficMultiplier <= 1 || maxMult <= 1) return 0;
  const totalKm = o.segments.reduce((a, s) => a + s.km, 0);
  const roadKm = o.segments.filter((s) => s.mode === "auto" || s.mode === "cab" || s.mode === "bus").reduce((a, s) => a + s.km, 0);
  const share = totalKm > 0 ? roadKm / totalKm : 0;
  return ((o.trafficMultiplier - 1) / (maxMult - 1)) * share;
}

export interface ScoreParts {
  cost: number;
  time: number;
  co2: number;
  walk: number;
  traffic: number;
  safety: number;
  rain: number;
}

/**
 * Weighted score parts per option (lower = better). Normalization is over
 * non-excluded options. `rankOptions` sums these, so the explanation panel
 * shows exactly the numbers that decided the order.
 */
export function scoreParts(options: TransportOption[], ctx: Pick<LegContext, "city" | "departAt" | "preference" | "safety">): Map<string, ScoreParts> {
  const w = effectiveWeights(ctx);
  const pool = options.filter((o) => !o.excluded);
  const base = pool.length ? pool : options;
  const nCost = normalizer(base.map(costMid), MIN_SPAN.cost);
  const nTime = normalizer(base.map((o) => o.minutes), MIN_SPAN.minutes);
  const nCo2 = normalizer(base.map((o) => o.co2g), MIN_SPAN.co2g);
  const nWalk = normalizer(base.map((o) => o.walkMeters), MIN_SPAN.walkMeters);
  const maxMult = maxTrafficMultiplier(ctx.city);
  return new Map(
    options.map((o) => [
      o.id,
      {
        cost: w.cost * nCost(costMid(o)),
        time: w.time * nTime(o.minutes),
        co2: w.co2 * nCo2(o.co2g),
        walk: w.walk * nWalk(o.walkMeters),
        traffic: w.traffic * trafficExposure(o, maxMult),
        safety: w.safety * Math.min(1, o.penalties.nightWalk + o.penalties.nightBus),
        rain: o.penalties.rain,
      },
    ]),
  );
}

export const sumParts = (p: ScoreParts) => p.cost + p.time + p.co2 + p.walk + p.traffic + p.safety + p.rain;

/**
 * Score and rank options (lower score = better). Excluded options are ranked
 * after all others. Tie-break: lower cost midpoint, then fewer minutes.
 */
export function rankOptions(options: TransportOption[], ctx: Pick<LegContext, "city" | "departAt" | "preference" | "safety">): TransportOption[] {
  const parts = scoreParts(options, ctx);
  const scored = options.map((o) => {
    const s = sumParts(parts.get(o.id)!);
    return { ...o, score: Number.isFinite(s) ? Math.round(s * 10000) / 10000 : 1 };
  });

  scored.sort((a, b) => {
    if (a.excluded !== b.excluded) return a.excluded ? 1 : -1;
    if (Math.abs(a.score - b.score) > 1e-9) return a.score - b.score;
    const dc = costMid(a) - costMid(b);
    if (dc !== 0) return dc;
    return a.minutes - b.minutes;
  });
  return scored.map((o, i) => ({ ...o, rank: i + 1 }));
}

/** Build + rank. */
export function scoreLeg(ctx: LegContext): TransportOption[] {
  return rankOptions(buildOptions(ctx), ctx);
}
