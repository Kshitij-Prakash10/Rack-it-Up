# SF12 — Transport availability and fare credibility audit

> Audit of 16 Dec 2026, kept as evidence. The suspect values listed here are still estimates in the app and are labelled "~₹ est.".

Base: `semifinal` @ 4d5f9f9. Branch `c/SF12-semifinal`. Accessed 2026-12-16.
Scope: every city × mode `src/features/transport` can produce. Tariff data was **not** edited. Every value below is a proposal for the data owner (C, `data/seed/<city>/tariffs.json`).
"Unverified" means I could not reach an official source from this sandbox (the network allowlist excludes government and news sites). URLs are the ones already cited in the tariff file, where there is one.

## How it was audited

`src/features/transport/audit.test.ts` (offline: committed route cache or haversine, no OSRM, no LLM) runs over all 31 cities:

- **Tariff self-consistency**: metro slabs ascend in km and fare and the last slab is open-ended; bus cap ≥ base; airport-bus max ≥ min; cab surge ≤ 2.0; night multiplier ≥ 1; `bikeTaxiAllowed` is false.
- **Fare sanity** (`fareFor`, every mode, 14 distances from 0 to 80 km, at 03:00, 09:30, 13:00 and 22:30): finite, integer, min ≤ max, ≥ the mode's minimum fare, and monotonic in distance.
- **Component bounds**: the airport-bus fare stays inside [minInr, maxInr]; the bus fare stays ≤ its cap; the night auto fare is ≥ the day fare.
- **Legs**: a short (~1.5 km), medium (~6 km) and long (~18 km) landmark pair per city, plus an airport leg where the city has an airport. Each runs at 4 times × safety standard/high × party 1/4. It checks that:
  - metro appears only with an active fare table and stations at both ends;
  - auto appears only where autos run;
  - a walk-only option over 3 km is never offered as usable;
  - every option has integer costs at or above its cheapest paid segment's minimum fare;
  - cabs are labelled estimated;
  - every leg has at least one usable option.

Before the fix: 9 failures across 3 cities (Mumbai, Shimla, Darjeeling). After the fix: 315/315 pass.

## Logic bugs fixed (in `src/features/transport/`)

| # | City | Bug | Evidence (before) | Fix |
|---|---|---|---|---|
| 1 | mumbai | `airportBusFare` rounded to ₹10 *after* clamping, so ₹151 became ₹150 (below the tariff floor) and ₹276 became ₹280 (above the cap) | `mumbai airport bus 0 km ≥ min: expected 150 to be ≥ 151` | Round first, then clamp to [minInr, maxInr]. Bengaluru and the other cities are unchanged (their bounds are multiples of ₹10) |
| 2 | shimla, darjeeling | Metered "Auto (meter, est.)" was offered, and the airport bus last mile was an auto, although both tariff notes say there are no autos on the hill roads | `shimla shm_mall→shm_lakkar auto`; `darjeeling djl_airport→djl_kunga airport_bus: ['bus','auto']` | `availability.ts` `autoAvailable()`: the auto option is omitted there, and access/last-mile legs over the walking limit use a cab segment (estimated band, cab sources) |
| 3 | all | Metro relied only on landmark `metroStation` tags. A station-tagged landmark in a city whose table is `"none"` would have been priced from the placeholder ₹30 slab | Regression test: Bengaluru station landmarks with `city: "mumbai"` gave a metro option before the guard | `metroAvailable()`: requires `metro.activeTable !== "none"` as well as both stations |

Checked and found correct, with no change needed:
- auto: base + max(0, km − baseKm) × perKm, × night multiplier inside a wrap-around window; `Math.round` at the end.
- bus: capped.
- metro: slab lookup.
- cab: band with surge capped at 2.0, and min ≤ max.
- per-vehicle `Math.ceil(party / maxPassengers)` for auto and cab; per-head metro and bus fares × party (integers).
- walk-only: excluded above 3 km and omitted above 10 km.
- night walk over 500 m: excluded at safety=high.
- metro: excluded outside service hours.
- auto: not offered above 20 km.
- "~₹ est." semantics: `costEstimated` is unchanged, and cab and every non-own-tariff fare stay estimated.

## Per-city findings

Sample fares are computed from the current tariff formulas. Auto is shown for 2 / 5 / 15 km by day. Bus is shown for 2 / 10 km. Metro is shown for 2 / 10 / 30 km.

| City | Auto confidence | Auto 2/5/15 km | Auto night | Bus 2/10 km | Metro 2/10/30 km | Airport bus band |
|---|---|---|---|---|---|---|
| agra | estimate | ₹30 / ₹75 / ₹225 | ×1.25 23:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | City bus: ₹150–₹350 |
| ahmedabad | estimate | ₹34 / ₹79 / ₹229 | ×1.25 23:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | City bus to the airport: ₹150–₹350 |
| amritsar | estimate | ₹30 / ₹75 / ₹225 | ×1.25 23:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | City bus: ₹150–₹350 |
| bengaluru | official | ₹36 / ₹90 / ₹270 | ×1.5 22:00–05:00 | ₹6 / ₹18 (cap ₹30) | ₹10 / ₹50 / ₹90 | Vayu Vajra (BMTC airport bus): ₹150–₹350 |
| bhubaneswar | estimate | ₹40 / ₹94 / ₹274 | ×1.25 22:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | Mo Bus (CRUT) airport route: ₹150–₹350 |
| chandigarh | estimate | ₹30 / ₹75 / ₹225 | ×1.25 23:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | City bus to the airport: ₹150–₹350 |
| chennai | official | ₹55 / ₹130 / ₹380 | ×1.5 22:00–05:00 | ₹5 / ₹17 (cap ₹30) | ₹10 / ₹30 / ₹50 | MTC airport bus: ₹150–₹350 |
| darjeeling | estimate | ₹63 / ₹138 / ₹388 | ×1.25 21:00–06:00 | ₹6 / ₹18 (cap ₹30) | not offered | Shared jeep: ₹150–₹350 |
| delhi | official | ₹36 / ₹69 / ₹179 | ×1.25 23:00–05:00 | ₹5 / ₹15 (cap ₹15) | ₹11 / ₹32 / ₹54 | DTC airport bus: ₹150–₹350 |
| goa | estimate | ₹60 / ₹120 / ₹320 | ×1.25 23:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | KTC airport shuttle: ₹150–₹350 |
| guwahati | estimate | ₹40 / ₹94 / ₹274 | ×1.25 22:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | ASTC airport bus: ₹150–₹350 |
| hampi | estimate | ₹40 / ₹100 / ₹300 | ×1.5 21:00–06:00 | ₹6 / ₹18 (cap ₹30) | not offered | KSRTC bus: ₹150–₹350 |
| hyderabad | official | ₹36 / ₹78 / ₹218 | ×1.5 23:00–05:00 | ₹6 / ₹18 (cap ₹30) | ₹11 / ₹47 / ₹69 | Pushpak (TGSRTC airport bus): ₹100–₹300 |
| jaipur | estimate | ₹30 / ₹75 / ₹225 | ×1.25 23:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | City bus to the airport: ₹150–₹350 |
| jaisalmer | estimate | ₹30 / ₹75 / ₹225 | ×1.25 23:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | City bus: ₹150–₹350 |
| jodhpur | estimate | ₹30 / ₹75 / ₹225 | ×1.25 23:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | City bus: ₹150–₹350 |
| kochi | official | ₹38 / ₹83 / ₹233 | ×1.5 22:00–05:00 | ₹10 / ₹22 (cap ₹30) | not offered | KSRTC airport bus: ₹150–₹350 |
| kolkata | estimate | ₹30 / ₹75 / ₹225 | ×1.25 23:00–05:00 | ₹6 / ₹18 (cap ₹30) | ₹5 / ₹15 / ₹30 | WBTC airport bus: ₹150–₹350 |
| lucknow | estimate | ₹30 / ₹75 / ₹225 | ×1.25 23:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | City bus to the airport: ₹150–₹350 |
| madurai | reported | ₹55 / ₹130 / ₹380 | ×1.5 22:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | City bus to the airport: ₹150–₹350 |
| manali | estimate | ₹63 / ₹138 / ₹388 | ×1.25 21:00–06:00 | ₹6 / ₹18 (cap ₹30) | not offered | HRTC bus: ₹150–₹350 |
| mumbai | official | ₹36 / ₹91 / ₹273 | ×1.25 00:00–05:00 | ₹10 / ₹15 (cap ₹60) | not offered | BEST Chalo Airport Express (premium AC): ₹151–₹276 |
| mysuru | estimate | ₹36 / ₹90 / ₹270 | ×1.5 22:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | City bus: ₹150–₹350 |
| ooty | estimate | ₹60 / ₹120 / ₹320 | ×1.25 21:00–06:00 | ₹6 / ₹18 (cap ₹30) | not offered | City bus: ₹150–₹350 |
| puducherry | estimate | ₹44 / ₹98 / ₹278 | ×1.5 22:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | City bus: ₹150–₹350 |
| pune | reported | ₹40 / ₹100 / ₹300 | ×1.25 00:00–05:00 | ₹10 / ₹22 (cap ₹30) | not offered | City bus to the airport: ₹150–₹350 |
| rishikesh | estimate | ₹30 / ₹75 / ₹225 | ×1.5 21:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | City bus: ₹150–₹350 |
| shimla | estimate | ₹63 / ₹138 / ₹388 | ×1.25 22:00–06:00 | ₹6 / ₹18 (cap ₹30) | not offered | HRTC bus: ₹150–₹350 |
| thiruvananthapuram | official | ₹38 / ₹83 / ₹233 | ×1.5 22:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | KSRTC city bus: ₹150–₹350 |
| udaipur | estimate | ₹30 / ₹75 / ₹225 | ×1.25 23:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | City bus: ₹150–₹350 |
| varanasi | estimate | ₹30 / ₹75 / ₹225 | ×1.25 23:00–05:00 | ₹6 / ₹18 (cap ₹30) | not offered | City bus to the airport: ₹150–₹350 |

## Suspect tariff values (proposals for the data owner, not applied)

| # | Cities | Field | Current | Concern | Status |
|---|---|---|---|---|---|
| D1 | 28 cities (all except bengaluru itself, hyderabad, mumbai) | `airportBus.minInr/maxInr/perKmInr` | ₹150–₹350, ₹8/km (the Bengaluru Vayu Vajra template) | Labelled "City bus" in agra, amritsar, jaisalmer, jodhpur, udaipur, rishikesh, hampi, mysuru, ooty and others. An ordinary city bus with a ₹150 floor is implausible to a judge, and several of these cities have no airport bus at all. Ooty has no airport landmark, so its band is unused | unverified; propose per-city values or an `airportBus.available` flag |
| D2 | all 31 | `cab.*` | identical Bengaluru band (₹50–100 base, ₹14–22/km, ₹1–2/min) | Shown as "Cab (app)" everywhere. App aggregators reportedly don't operate in Goa (state taxi rules, GoaMiles) and are sparse in shimla, manali, darjeeling, hampi and jaisalmer, where union taxis are negotiated | unverified; propose `cab.label`/`cab.available` per city |
| D3 | 26 cities with `bus.confidence: estimate` | `bus` | ₹6 base / 2 km, ₹1.5/km, cap ₹30 (template) | No primary source. Kochi, Pune and Mumbai already have official minimum fares. Hill-state buses (HRTC) and KSRTC use different slab tables | unverified |
| D4 | darjeeling, shimla | `auto.*` | ₹50 / 1.5 km + ₹25/km | The notes say there are no autos. The scorer now ignores these values, but `fareFor(city, "auto")` (used by the matcher) still prices them | propose `auto.available: false` (see code proposal P1) |
| D5 | kolkata | `metro.slabs` | ₹5 / ₹10 / ₹15 / ₹20 / ₹30 at 2/5/10/20/∞ km | The note says 7 slabs from ₹5 to ₹30, but the file has 5 with no ₹25 step, so breakpoints are approximate | unverified |
| D6 | bengaluru | `metro.slabs` 6–25 km | ₹40–₹80 interpolated | Marked estimated in the file; verify on the BMRCL fare calculator | unverified (sources: storyboard18-bmrcl-2025, dh-bmrcl-backlash-2025) |
| D7 | hyderabad | `metro.slabs` intermediate | ₹17–₹65 | Only the min (₹11) and max (₹69) are official per the note | unverified |
| D8 | mumbai | `auto` | ₹27 / 1.5 km + ₹18.22/km, `confidence: official` | Dated "effective 1 Sep 2026" in the note; I could not re-check it. The midnight 25% charge is unverified | unverified |
| D9 | chennai, madurai | `auto` | ₹50 / 1.8 km + ₹25/km | ₹25/km is high next to other metros (₹11–₹20). Cited as an Oct 2026 TN order; not re-checked | unverified |
| D10 | mumbai | `airportBus` | ₹151–₹276 (BEST Chalo, 2024 launch fares) | The note says the current status is unverified. Premium AC, not an ordinary bus | unverified |
| D11 | mumbai, kochi, pune, ahmedabad, jaipur, lucknow, agra | `metro.activeTable: "none"` | metro never offered | The notes say these cities have operating metros. Coverage gap, not a fare error; stations must be seeded first | data gap |
| D12 | many estimate cities | `auto.night` | ×1.25 23:00–05:00 template | No source per city | unverified |

## Code proposals outside SF12's write list

- **P1 (C, `src/lib/seed/schemas.ts` + tariffs)**: add optional `auto.available` and `cab.available`/`cab.label` (and `airportBus.available`). Then replace the `NO_AUTO_CITIES` list in `availability.ts`. This is a schema change, so it needs a `schema:` PR.
- **P2 (D, `src/features/matcher/index.ts`)**: don't offer a shared auto in cities where `autoAvailable(city)` is false (darjeeling, shimla); offer only a cab there.
