import { isNight } from "@/features/transport/time";
import type { Constraints, Itinerary, ItineraryItem, Leg } from "@/lib/schemas";
import { DAY_MINUTES, minutesOfDay, permittedSlots, previousEvening, SLOT_TIMES, TRANSIT_KINDS } from "./daySchedule";
import { slotForTime } from "./fallback";
import { estimateLeg, seedFor } from "./plan";
import { type RescueChange, type RescueResult, type RescueSettings } from "./rescueContract";
import { mustVisitPlace, type PlannerSeed } from "./template";
import { addMinutes, computeTotals, isWithinBudget } from "./totals";

const activity = (item: ItineraryItem) => item.kind === "food" || item.kind === "visit";
type Ride = { leg: Leg; cabG: number };
type PriceRide = (from: string, to: string, time: string, day: number, id: string) => Promise<Ride | null>;

function windowFor(c: Constraints, first: ItineraryItem, transferToStay: boolean, seed: PlannerSeed, change: RescueSettings) {
  const origin = first.placeLandmarkId && seed.landmark(first.placeLandmarkId);
  const previous = Boolean(transferToStay && origin && TRANSIT_KINDS.has(origin.kind) && previousEvening(c.departAt));
  const start = minutesOfDay(c.departAt ?? SLOT_TIMES[first.timeSlot]) - (previous ? DAY_MINUTES : 0);
  if (change.kind === "finish") return { start, limit: minutesOfDay(change.time) };
  if (change.kind === "delay") return { start: start + change.minutes, limit: DAY_MINUTES };
  const clock = minutesOfDay(change.time);
  const changed = clock - (previous ? DAY_MINUTES : 0);
  return { start: changed < start ? changed + DAY_MINUTES : changed, limit: DAY_MINUTES };
}

export async function rescueTrip(
  original: Itinerary,
  constraints: Constraints,
  change: RescueSettings,
  keep: readonly string[],
  seed: PlannerSeed = seedFor(original.city),
  priceRide: PriceRide = (from, to, time, day, id) => estimateLeg(constraints, from, to, time, day, id),
): Promise<RescueResult> {
  const ordered = [...original.items].sort((a, b) => a.day - b.day || a.order - b.order);
  const first = ordered[0];
  if (!first || first.day !== 1 || activity(first)) return { status: "conflict", reason: "route", titles: [] };
  const transferToStay = first.kind === "transit" && ordered[1]?.day === 1 && ordered[1]?.kind === "stay";
  const directTrip = ordered.every((i) => i.kind === "transit");
  const { start, limit } = windowFor(constraints, first, transferToStay, seed, change);
  const affected = change.kind === "finish" ? original.days : 1;
  if (start >= DAY_MINUTES || (affected === 1 && start >= limit)) return { status: "conflict", reason: "window", titles: [] };

  const must = mustVisitPlace(constraints, seed);
  const candidates = ordered.filter(activity);
  const originalDestination = constraints.destinationLandmarkId;
  const destination = originalDestination ? seed.landmark(originalDestination) : undefined;
  if (destination && (must || TRANSIT_KINDS.has(destination.kind)) &&
      !ordered.some((i) => i.placeLandmarkId === originalDestination)) {
    return { status: "conflict", reason: "protected", titles: [destination.name] };
  }
  const protectedIds = new Set(candidates.filter((i) => keep.includes(i.id) || i.placeLandmarkId === must?.landmarkId).map((i) => i.id));
  const prices = new Map<string, Promise<Ride | null>>();
  const price = (from: string, to: string, at: number, day: number, id: string) => {
    const time = addMinutes("00:00", at);
    const key = JSON.stringify([from, to, time]);
    let pending = prices.get(key);
    if (!pending) {
      pending = priceRide(from, to, time, day, id);
      prices.set(key, pending);
    }
    return pending.then((ride) => ride && ({ ...ride, leg: { ...ride.leg, id, day } }));
  };

  const items: ItineraryItem[] = [];
  const rides: Ride[] = [];
  const missed = new Map<string, RescueChange["reason"]>();
  let pending: ItineraryItem[] = [];

  for (let day = 1; day <= original.days; day++) {
    const previousItems = ordered.filter((i) => i.day === day);
    const previousLegs = original.legs.filter((l) => l.day === day);
    if (!previousItems.length) continue;
    const keepDay = async () => {
      items.push(...previousItems);
      for (const leg of previousLegs) {
        const estimate = await price(leg.fromLandmarkId, leg.toLandmarkId, minutesOfDay(leg.departAt), day, leg.id);
        rides.push({ leg, cabG: estimate?.cabG ?? leg.co2g });
      }
    };
    if (day !== affected && pending.length === 0) {
      await keepDay();
      continue;
    }

    const firstActivity = previousItems.findIndex(activity);
    const lastActivity = previousItems.findLastIndex(activity);
    const leads = firstActivity < 0
      ? previousItems.filter((i, index) => index === 0 || (index === 1 && previousItems[0].kind === "transit" && i.kind === "stay"))
      : previousItems.slice(0, firstActivity);
    const tails = firstActivity < 0 ? previousItems.slice(leads.length) : previousItems.slice(lastActivity + 1);
    const dayLimit = day === affected ? limit : DAY_MINUTES;
    // Later days keep their original start (e.g. leaving the hotel in the morning), not midnight.
    const dayStart = day === 1 ? start : minutesOfDay(SLOT_TIMES[previousItems[0].timeSlot]);
    const placed = new Map<ItineraryItem["timeSlot"], ItineraryItem>();
    const previousActivities = previousItems.filter(activity);
    const occupiedTwice: ItineraryItem[] = [];
    for (const stop of previousActivities) {
      if (placed.has(stop.timeSlot)) occupiedTwice.push(stop);
      else placed.set(stop.timeSlot, stop);
    }

    // Try carried stops in seeded visit windows. A protected stop can displace an optional one.
    for (const stop of [...pending].sort((a, b) => Number(protectedIds.has(b.id)) - Number(protectedIds.has(a.id)))) {
      const place = seed.places.find((p) => p.landmarkId === stop.placeLandmarkId && p.name === stop.title);
      if (!place) continue;
      const slots = permittedSlots(place).filter((slot) => minutesOfDay(SLOT_TIMES[slot]) + place.durationMin <= dayLimit);
      const open = slots.find((slot) => !placed.has(slot));
      const slot = open ?? (protectedIds.has(stop.id) ? slots.find((s) => !protectedIds.has(placed.get(s)!.id)) : undefined);
      if (slot) placed.set(slot, { ...stop, timeSlot: slot });
    }

    // A later day is only rebuilt when a carried stop actually fits into it; otherwise it stays as planned.
    if (day !== affected && !pending.some((stop) => [...placed.values()].some((p) => p.id === stop.id))) {
      await keepDay();
      continue;
    }

    const requiredTail = tails.length ? tails : leads.at(-1)?.kind === "stay" && placed.size
      ? [{ ...leads.at(-1)!, id: `rescue-back-${day}`, title: leads.at(-1)!.title.replace(/^(Check in: |Start from )/, "Back to "), estCostInr: 0, costEstimated: false, note: null }]
      : [];
    let stops = [...placed.values(), ...occupiedTwice].sort((a, b) => SLOT_TIMES[a.timeSlot].localeCompare(SLOT_TIMES[b.timeSlot]));
    while (true) {
      const dayItems: ItineraryItem[] = [];
      const dayRides: Ride[] = [];
      let ready = dayStart;
      let from: string | null = null;
      let blocked: ItineraryItem | null = null;
      let failure: RescueChange["reason"] = "route";
      for (const stop of [...leads, ...stops, ...requiredTail]) {
        const id = stop.placeLandmarkId;
        if (!id || !seed.landmark(id)) { blocked = stop; break; }
        const visit = activity(stop);
        const tail = requiredTail.includes(stop);
        const incoming = tail && stop.kind === "transit" && !directTrip ? previousLegs.find((l) => l.toLandmarkId === id) : undefined;
        const terminalDeadline = incoming ? minutesOfDay(incoming.departAt) + incoming.minutes : dayLimit;
        const at = visit ? Math.max(ready, minutesOfDay(SLOT_TIMES[stop.timeSlot]))
          : incoming && change.kind !== "finish" ? Math.max(ready, minutesOfDay(incoming.departAt)) : ready;
        const ride: Ride | null = from && from !== id ? await price(from, id, at, day, `leg-d${day}-${dayRides.length + 1}`) : null;
        if (from && from !== id && !ride) { blocked = stop; break; }
        const arrive: number = at + (ride?.leg.minutes ?? 0);
        const place = visit ? seed.places.find((p) => p.landmarkId === id && p.name === stop.title) : null;
        const actualSlot = slotForTime(addMinutes("00:00", arrive));
        const end: number = arrive + (place?.durationMin ?? 0);
        if (end > Math.min(dayLimit, terminalDeadline) || (visit && end >= DAY_MINUTES) || (visit && (!place || !permittedSlots(place).includes(actualSlot)))) {
          blocked = stop;
          failure = "window";
          break;
        }
        if (ride) dayRides.push(ride);
        const priorNote = !dayItems.length && stop.kind === "transit" ? null
          : stop.note?.replace(/^Estimated arrival \d{2}:\d{2} on (?:day \d+|the evening before day 1)\.\s*/, "") || null;
        const instant = addMinutes("00:00", arrive);
        const note = stop.kind === "transit" || (transferToStay && day === 1 && dayItems.length === 1)
          ? [`Estimated ${instant} IST ${arrive < 0 ? "before day 1" : `on day ${day}`}.`, priorNote].filter(Boolean).join(" ")
          : priorNote;
        dayItems.push({ ...stop, day, order: dayItems.length, timeSlot: actualSlot, note });
        ready = end;
        from = id;
      }
      if (!blocked) {
        items.push(...dayItems);
        rides.push(...dayRides);
        const used = new Set(dayItems.map((i) => i.id));
        pending = [...pending, ...previousActivities].filter((i) => !used.has(i.id));
        break;
      }
      if (activity(blocked)) {
        const place = seed.places.find((p) => p.landmarkId === blocked!.placeLandmarkId && p.name === blocked!.title);
        const next = place && permittedSlots(place).filter((slot) => SLOT_TIMES[slot] > SLOT_TIMES[blocked!.timeSlot] &&
          minutesOfDay(SLOT_TIMES[slot]) + place.durationMin <= dayLimit && !stops.some((i) => i.timeSlot === slot))
          .sort((a, b) => SLOT_TIMES[a].localeCompare(SLOT_TIMES[b]))[0];
        if (next) {
          stops = stops.map((s) => s.id === blocked!.id ? { ...s, timeSlot: next } : s)
            .sort((a, b) => SLOT_TIMES[a.timeSlot].localeCompare(SLOT_TIMES[b.timeSlot]));
          missed.set(blocked.id, failure);
          continue;
        }
      }
      // If a commitment fails, shorten the day before giving up. Try removing optional stops first.
      const drop = activity(blocked) ? blocked : requiredTail.includes(blocked)
        ? stops.findLast((stop) => !protectedIds.has(stop.id)) ?? stops.at(-1)
        : undefined;
      if (!drop) return { status: "conflict", reason: failure, titles: [blocked.title] };
      missed.set(drop.id, failure);
      stops = stops.filter((s) => s.id !== drop.id);
    }
  }

  const kept = new Map(items.map((i) => [i.id, i]));
  const conflicts = candidates.filter((i) => protectedIds.has(i.id) && !kept.has(i.id));
  if (conflicts.length) return { status: "conflict", reason: "protected", titles: conflicts.map((i) => i.title) };

  const changes: RescueChange[] = candidates.flatMap((stop) => {
    const revised = kept.get(stop.id);
    return revised?.day === stop.day && revised.timeSlot === stop.timeSlot ? [] : [{
      id: stop.id, title: stop.title, fromDay: stop.day, toDay: revised?.day ?? null,
      reason: missed.get(stop.id) ?? (revised ? "window" : "protected"),
    }];
  });
  const legs = rides.map((r) => r.leg);
  const totals = computeTotals(items, legs, constraints.partySize, rides.reduce((sum, ride) => sum + ride.cabG, 0));
  const budgetInr = original.budgetInr;
  const warnings = original.warnings.filter((warning) => /^(Travel from |Couldn't find |Prices are estimates)/.test(warning));
  if (constraints.safety === "high" && legs.some((leg) => isNight(original.city, leg.departAt))) {
    warnings.push("Night rules affect which walks and buses appear in your plan.");
  }
  return {
    status: "ready", changes, protectedCount: protectedIds.size, retained: candidates.filter((i) => kept.has(i.id)).length,
    reason: change.kind, arrival: change.kind === "finish" ? null : addMinutes("00:00", start),
    itinerary: { ...original, items, legs, totals, warnings, withinBudget: isWithinBudget(totals.totalInr, budgetInr) },
  };
}
