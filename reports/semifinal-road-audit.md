# SF04 · City road-data audit (semifinal)

Base: `semifinal` @ 4d5f9f9. Branch: `c/SF04-semifinal`. Date: 16 Dec 2026.

> **Re-run on 17 Dec 2026 (`main` 22ee6e9):** 31 cities, 607 landmarks, 12,630 of 12,632 pairs cached, 0 errors and 0 pairs on the straight-line fallback. The two uncached pairs are the same Mumbai points 15 m apart. Mysuru and Varanasi each gained one landmark since the table below.

## Reproduce

```sh
node scripts/semifinal-road-audit.mjs            # offline, Markdown summary (exit 1 on hard errors)
node scripts/semifinal-road-audit.mjs --json     # offline, every finding
node scripts/semifinal-road-audit.mjs goa hampi  # offline, selected cities
# opt-in network (OSRM public server, one request per city, >= 1.1 s apart):
node scripts/semifinal-road-audit.mjs --snap [city ...]                            # snap distances, writes nothing
node --experimental-strip-types scripts/semifinal-road-audit.mjs --fill <city>     # adds missing pairs only
```

The offline audit reads `data/seed/<city>/landmarks.json` and `data/cache/osrm/<city>.json` only. It checks:
coverage of every ordered landmark pair, duplicate cache keys (raw text, since `JSON.parse` hides them),
duplicate landmark IDs, orphan keys, non-finite / non-positive values and `minutes < 0.1`, coordinate
anomalies (non-finite, outside India, > 80 km from the city's median point), co-located landmarks
(< 50 m), short legs (road < 80% of the straight line when that is >= 1 km), long detours (> 3.5x),
average speed outside 4–90 km/h, and asymmetry (> 1.5x and > 2 km; reported, retained).

`--fill` calls the existing `osrmTable()` from `src/lib/geo/osrm.ts` once, adds only directed pairs that
are missing, that OSRM routed, and that pass the short-leg and speed checks. It never rewrites a key,
never copies a reverse direction, never writes a ferry or estimated distance, keeps key order and the
file's own formatting, and appends new keys at the end of `routes`. A dead OSRM host writes nothing.

## Before / after (per city)

Measured coverage only. A covered pair means OSRM returned a road route between the points OSRM
snapped the landmarks to; it is not proof the landmark itself is reachable by car (see below).

| City | Landmarks | Possible | Cached before | Cached after | Fallback before | Fallback after |
|---|---:|---:|---:|---:|---:|---:|
| agra | 20 | 380 | 380 | 380 | 0 | 0 |
| ahmedabad | 19 | 342 | 342 | 342 | 0 | 0 |
| amritsar | 17 | 272 | 272 | 272 | 0 | 0 |
| **bengaluru** | 44 | 1892 | **1632** | **1892** | **260** | **0** |
| bhubaneswar | 18 | 306 | 306 | 306 | 0 | 0 |
| chandigarh | 16 | 240 | 240 | 240 | 0 | 0 |
| chennai | 24 | 552 | 552 | 552 | 0 | 0 |
| darjeeling | 14 | 182 | 182 | 182 | 0 | 0 |
| delhi | 34 | 1122 | 1122 | 1122 | 0 | 0 |
| goa | 28 | 756 | 756 | 756 | 0 | 0 |
| guwahati | 15 | 210 | 210 | 210 | 0 | 0 |
| hampi | 17 | 272 | 272 | 272 | 0 | 0 |
| hyderabad | 26 | 650 | 650 | 650 | 0 | 0 |
| jaipur | 21 | 420 | 420 | 420 | 0 | 0 |
| jaisalmer | 14 | 182 | 182 | 182 | 0 | 0 |
| jodhpur | 14 | 182 | 182 | 182 | 0 | 0 |
| kochi | 18 | 306 | 306 | 306 | 0 | 0 |
| kolkata | 25 | 600 | 600 | 600 | 0 | 0 |
| lucknow | 17 | 272 | 272 | 272 | 0 | 0 |
| madurai | 14 | 182 | 182 | 182 | 0 | 0 |
| manali | 14 | 182 | 182 | 182 | 0 | 0 |
| mumbai | 26 | 650 | 648 | 648 | 0 (2 missing, co-located) | 0 (2 missing, co-located) |
| mysuru | 18 | 306 | 306 | 306 | 0 | 0 |
| ooty | 16 | 240 | 240 | 240 | 0 | 0 |
| puducherry | 16 | 240 | 240 | 240 | 0 | 0 |
| pune | 17 | 272 | 272 | 272 | 0 | 0 |
| rishikesh | 14 | 182 | 182 | 182 | 0 | 0 |
| shimla | 14 | 182 | 182 | 182 | 0 | 0 |
| thiruvananthapuram | 15 | 210 | 210 | 210 | 0 | 0 |
| udaipur | 18 | 306 | 306 | 306 | 0 | 0 |
| varanasi | 22 | 462 | 462 | 462 | 0 | 0 |
| **Total** | 605 | 12552 | **12290** | **12550** | **260** | **0** |

Hard errors before and after: none (no duplicate keys or landmark IDs, no orphan keys, no non-finite,
non-positive or < 0.1 min values, no non-finite coordinates).

## Changed pairs: Bengaluru (+260, additions only)

Cause: four landmarks added after the last warm (`smvt`, `kr_puram_station`, `brahmins_coffee_bar`,
`bangalore_fort`) had only the 9 hero/venue pairs each way. All 260 missing directed pairs came from one
OSRM `table` request over the 44 landmarks (rounded like the existing file: km 3 dp, minutes 1 dp). None
were skipped. `git diff --numstat`: `1040 0 data/cache/osrm/bengaluru.json` (260 x 4 lines, no line
changed or removed).

Evidence:
- Drift check in the same request: all 1632 committed Bengaluru keys match today's table answer within
  1% (median 0%, max 0%), so the new values are on the same basis as the old ones.
- All four new landmarks snap within 250 m of a road (`--snap bengaluru`).
- Both directions of changed samples (cache value; `ksr_station <-> smvt` also re-checked with the
  OSRM `route` service, identical: 10.725 km / 13.7 min and 10.644 km / 14.3 min, snaps 30 m and 43 m):

| Pair | Forward km / min | Reverse km / min |
|---|---|---|
| ksr_station <-> smvt | 10.725 / 13.7 | 10.644 / 14.3 |
| blr_airport <-> kr_puram_station | 39.422 / 36.7 | 38.986 / 36.1 |
| smvt <-> kr_puram_station | 5.797 / 7.8 | 6.408 / 8.8 |
| indiranagar <-> bangalore_fort | 9.768 / 11 | 8.615 / 10.3 |
| bangalore_fort <-> brahmins_coffee_bar | 2.353 / 3 | 1.566 / 2.7 |

- After the fill the audit reports 0 short legs and 0 speed flags for Bengaluru. Three new asymmetry
  flags (`kr_puram_station <-> phoenix_marketcity` 2.673/5.42 km, `brahmins_coffee_bar <->
  visvesvaraya_museum` 4.529/7.012, `bangalore_fort <-> visvesvaraya_museum` 2.963/5.306) follow the
  same one-way pattern as existing flags (`tipu_palace <-> visvesvaraya_museum`) and are retained.

## Remaining fallbacks

- None. Every ordered pair of distinct landmarks in all 31 cities is cached, except Mumbai
  `bom_gateway <-> bom_bademiya`. Those two points are 15 m apart, so `route.ts` answers 0 km before it
  reads the cache; they never reach the haversine fallback. (See the suspected seed error below.)
- Free-text places that do not resolve to a landmark still use haversine x detour by design.

## Unrouteable by road (cached value is road-to-snapped-point; not changed)

OSRM snaps each point to the nearest drivable road. For these landmarks the last stretch is a boat or a
footpath, so the cached road leg ends at the bank or road head. No ferry or walking segment was
synthesized; the cached values were left as they are, because deleting them would only swap one
inaccurate number for a haversine estimate that also pretends a road exists.

| Landmark | Snap | Snapped to | Note |
|---|---:|---|---|
| guwahati `gau_umananda` (Peacock Island) | 716 m | 26.18993, 91.74569, south bank | boat-only; flagged legs: `gau_pan_bazaar <-> gau_umananda` 0.72 km vs 1.284 km straight (both ways), `gau_umananda -> gau_fancy_bazaar` 1.186 vs 1.637 |
| udaipur `udr_jag_mandir` (island) | 585 m | 24.56771, 73.68384, lake shore | boat-only; legs not short, so not flagged, but same issue |
| hampi `hmp_kodandarama` (coracle point) | 709 m | 15.33457, 76.46205, Hampi Kamalapura Road | riverside footpath; flagged `hmp_hemakuta <-> hmp_kodandarama` 0.48 km vs 1.033 km straight (both ways) |
| hampi `hmp_vittala` | 749 m | — | vehicle-free zone around the temple |
| hampi `hmp_matanga` | 734 m | Hampi Kamalapura Road | hilltop, steps only |
| puducherry `pdy_ousteri` | 884 m | — | lake/wetland; nearest road far from the point |

Other snaps over 250 m (airports, parks, lakes, forts; usually a large polygon whose centre is off-road):
agr_sikandra 374, amd_science_city 416, atq_airport 382, bbi_airport 471, bbi_nandankanan 361,
ixc_airport 396, ixc_sukhna 470, maa_guindy 398, maa_theosophical 360, djl_airport 598, del_red_fort 284,
del_raj_ghat 252, goi_airport 283, goi_mopa 599, goi_dudhsagar 407, goi_cabo_de_rama 254, hyd_kbr 415,
jai_jal_mahal 367, jdh_kaylana 260, ccu_airport 448, ccu_botanic 443, lko_airport 258, lko_ambedkar 328,
mdu_airport 287, mdu_samanar 250, mnl_airport 274, bom_airport 640, bom_haji_ali 254 (causeway),
mys_brindavan 298, mys_ranganathittu 562, mys_airport 329, ooty_avalanche 514, pnq_sinhagad 294,
rsk_shivpuri 359, tvm_airport 279 (metres). Bengaluru, Jaisalmer, Kochi, Shimla, Varanasi: all within 250 m.

## Suspected seed errors (not edited: `data/seed/` is outside this task's write list)

- mumbai `bom_bademiya` is at 18.92194, 72.83457, 15 m from `bom_gateway` (the Gateway forecourt).
  Nominatim (OSM node 3408261570, "Bademiya Restaurant", Nowroji Ferdonji Street) puts it at
  18.92216, 72.83198, about 270 m west. Fixing the seed makes the two missing Mumbai pairs routable.
- udaipur `udr_city_palace` / `udr_pichola` both snap to one point: cached 0.003 km / 0.1 min each way
  (speed flag, 1.8 km/h). The points are about 70 m apart, so this is a near-zero leg, not a wrong road.
- Co-located (< 50 m) landmarks, harmless but worth a look: agra `agr_sadar` / `agr_panchhi` 26 m, hampi
  `hmp_bus_stand` / `hmp_hampi_bazaar` 11 m, hyderabad `hyd_charminar` / `hyd_nimrah` 49 m,
  thiruvananthapuram `tvm_thampanoor_bus` / `tvm_ich` 50 m, udaipur `udr_lal_ghat` / `udr_bagore` 37 m.
- hampi `hmp_hubballi_airport` is 148 km from the city's median point. Intentional (Hubballi is the
  nearest airport used for Hampi), listed only because the anomaly check flags it.
- thiruvananthapuram `tvm_airport <-> tvm_shanghumukham`: 10.2 km road vs 0.74 km straight (x13.8). The
  seed point snaps 279 m to the nearest road, and the airfield lies between it and the beach. Worth
  confirming which terminal the point should represent.

## Other review flags (retained)

- 277 long detours (> 3.5x straight line), mostly where rivers, hills, lakes or runways force a detour:
  rishikesh 70, shimla 61, hampi 54, jaipur 32, darjeeling 16, goa 10, delhi 9, agra 8. Full list with
  `node scripts/semifinal-road-audit.mjs`.
- 59 asymmetric pairs (> 1.5x and > 2 km), e.g. Delhi ISBT, Mumbai CST and Kolkata Victoria Memorial.
  These follow one-way streets and divided roads; no reverse journey was copied over.

## Limitations

- Coverage is measured against OSRM's snapped points, not physical reachability of the landmark.
- Snap distances come from one table request per city on 16 Dec 2026; OSM data changes over time.
- Thresholds are review prompts tuned by hand; a flag is not proof of an error.
