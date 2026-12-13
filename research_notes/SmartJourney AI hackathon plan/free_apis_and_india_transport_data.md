# Free APIs and India Transport Data for a 48-hour AI Trip Planner / Multi-modal Comparison Demo

Research date: 2026-12-11. Method note: in this session, direct page fetches failed for operations.osmfoundation.org, open-meteo.com and openrouteservice.org (host not allowed in the sandbox network). Facts about them come from search-result extracts of those official pages. Where a fact is from training knowledge or standard documentation and was NOT re-verified this session, it is marked **[unverified this session]**.

## 1. Routing: OSRM demo server and alternatives (ORS, GraphHopper, Valhalla)

### Takeaway
Use the free OSRM FOSSGIS servers for car, bike and foot routes in the demo. Throttle to 1 request per second or less, and cache plus seed the demo city pairs. Keep openrouteservice (free key, 2,000 directions per day, 40 per minute) as the backup. Never compute transit routing live; seed it.

### Cited Findings
- OSRM demo server: sponsored by FOSSGIS, limited to "reasonable, non-commercial use-cases". Rule: "Do not exceed 1 request per second". No guarantees on uptime, latency or data freshness. — [OSRM wiki: Demo server](https://github.com/Project-OSRM/osrm-backend/wiki/Demo-server)
- The demo runs **car, foot and bike** profiles. These differ from the default osrm-backend profiles, especially bike and foot. Hosts: `router.project-osrm.org` and `routing.openstreetmap.de`. More detail at routing.openstreetmap.de/about.html. — [OSRM wiki: Demo server](https://github.com/Project-OSRM/osrm-backend/wiki/Demo-server)
- Example request from the wiki: `https://router.project-osrm.org/route/v1/driving/13.414167,52.521672;13.4197763,52.5003103?geometries=geojson&alternatives=true&steps=true&generate_hints=false`. Coordinates are **lon,lat**, separated by `;`. — [OSRM wiki: Demo server](https://github.com/Project-OSRM/osrm-backend/wiki/Demo-server)
- openrouteservice free Standard plan: Directions 2,000 per day and 40 per minute. A free key is required ("Generate a free Standard key"). — [openrouteservice plans](https://openrouteservice.org/plans/) (via search extract)
- The ORS quota uses a rolling 24-hour window that starts at the first request. — [ORS FAQ](https://giscience.github.io/openrouteservice/frequently-asked-questions)
- A user reported HTTP 429 at 40 requests per minute, which is consistent with the cap. — [ask.openrouteservice.org](https://ask.openrouteservice.org/t/rate-limitation-do-not-match-current-plan/7623)
- A third-party listing (apis.io) says the ORS Standard plan needs a paid HeiGIT subscription. This **contradicts** the official plans page, which labels it free. — [apis.io](https://apis.io/plans/openrouteservice/openrouteservice-plans-pricing/) vs [ORS plans](https://openrouteservice.org/plans/)

### Inferences
- **Profile URLs [unverified this session].** On routing.openstreetmap.de the profiles are separate paths: `https://routing.openstreetmap.de/routed-car/route/v1/driving/{lon},{lat};{lon},{lat}?overview=full&geometries=geojson`, `/routed-bike/route/v1/driving/...` and `/routed-foot/route/v1/driving/...`. On router.project-osrm.org the path segment `driving` is mostly car-only. Smoke-test the foot and bike paths first. Response fields: `routes[0].distance` (metres), `routes[0].duration` (seconds), `routes[0].geometry` (GeoJSON LineString), and `waypoints`. The `/table/v1/` endpoint returns distance and duration matrices.
- **ORS request format [unverified this session].** `GET https://api.openrouteservice.org/v2/directions/{driving-car|cycling-regular|foot-walking}?api_key=KEY&start=lon,lat&end=lon,lat`. Matrix, isochrones and geocoding are also on the free key, each with its own quota. Check the plans page.
- **GraphHopper and Valhalla.** No fresh data this session. GraphHopper has a free developer tier with a key. Valhalla has a public FOSSGIS instance at valhalla1.openstreetmap.de **[unverified this session]**.
- **Recommendation.** Primary: OSRM (routing.openstreetmap.de), no key. Fallback 1: ORS with a key. Fallback 2: a haversine distance times a detour factor (about 1.3 to 1.4 for Indian roads; this factor is an assumption) and divided by modal speed. Pre-cache 10 to 20 demo origin-destination pairs per city as JSON.
- **Duration correction.** OSRM car durations assume free-flow speeds and ignore Indian traffic. Multiply them by a traffic factor from section 6, or rebuild duration as distance divided by a TomTom-based speed.

### Gaps
- No verified current numbers for the GraphHopper free tier (credits per day) or the Valhalla public instance.
- I could not open the FOSSGIS German terms page directly.

## 2. Geocoding and POI: Nominatim, Photon, Overpass

### Takeaway
Use Nominatim only at 1 request per second or less, with a custom User-Agent, debounced and never per keystroke. Use Photon for autocomplete. Use Overpass for nearby POIs, cached per city. Seed key landmarks for each demo city.

### Cited Findings
- Nominatim public server policy:
  - Absolute maximum of 1 request per second, counted across the whole application and all its users.
  - The application must identify itself with a custom User-Agent or HTTP Referer. Stock library User-Agents are not accepted.
  - Access can be withdrawn for heavy use, and the policy can change without notice.
  - The policy applies only to the OSMF server.
  — [Nominatim Usage Policy](https://operations.osmfoundation.org/policies/nominatim/) (via search extract); [OSM wiki Nominatim](https://wiki.openstreetmap.org/wiki/Nominatim)
- The Nominatim policy has an LLM clause: an LLM may suggest the service only if it prominently points to the usage policy and explains the restrictions, and LLM-generated code must follow all the policy terms. — [Nominatim Usage Policy](https://operations.osmfoundation.org/policies/nominatim/) (via search extract)
- Heavy users are pointed to self-hosting or a commercial provider. — [OSM help forum](https://help.openstreetmap.org/questions/30056/onetime-bulk-reverse-geocoding-which-amout-is-okay/)

### Inferences
- **Nominatim example [unverified this session].** `https://nominatim.openstreetmap.org/search?q=MG+Road+Bengaluru&format=jsonv2&countrycodes=in&limit=5`. Reverse: `/reverse?lat=12.9757&lon=77.6050&format=jsonv2`. Send the header `User-Agent: SmartJourneyHackathon/0.1 (contact)`. The full policy also bans client-side autocomplete and requires caching results **[unverified this session; widely known policy terms]**.
- **Photon [unverified this session].** `https://photon.komoot.io/api/?q=indiranagar&lat=12.97&lon=77.59&limit=5` returns GeoJSON and is designed for search-as-you-type. It is a fair-use public demo, so debounce at about 300 ms.
- **Overpass [unverified this session].** POST to `https://overpass-api.de/api/interpreter`, for example:
  ```
  [out:json][timeout:25];
  (
    node["amenity"~"hospital|atm|fuel|restaurant|pharmacy"](around:1500,12.9716,77.5946);
    node["tourism"~"attraction|museum|viewpoint"](around:3000,12.9716,77.5946);
  );
  out center 50;
  ```
  The public instance enforces slot-based rate limiting; roughly fewer than 10,000 queries per day is the commonly cited guidance. Mirror: `https://overpass.kumi.systems/api/interpreter`. Use `way`/`nwr` with `out center` to include hospitals mapped as polygons.
- **Fallback.** Bundle a `landmarks.json` per city (about 30 POIs with lat/lon/category) so search works offline.

### Gaps
- I could not fetch the Overpass or Photon usage-policy pages this session, so their exact limits are not re-verified.

## 3. Weather: Open-Meteo

### Takeaway
Open-Meteo needs no key and is suitable for a non-commercial hackathon. The free tier is capped at fewer than 10,000 calls per day, 5,000 per hour and 600 per minute, with CC BY 4.0 attribution. Commercial use needs a paid plan.

### Cited Findings
- Free API terms: "Less than 10'000 API calls per day, 5'000 per hour and 600 per minute". Non-commercial use only. Data is CC BY 4.0 and attribution is required. — [Open-Meteo Terms](https://open-meteo.com/en/terms) (via search extract)
- The free API comes with no service guarantees. Commercial projects need a paid subscription. — [Open-Meteo Pricing](https://open-meteo.com/en/pricing) (via search extract)
- Some third-party blogs claim "no limits". This **contradicts** the official terms. — [dev.to](https://dev.to/0012303/open-meteo-api-free-weather-data-for-any-location-no-key-no-limits-no-bs-2j2) vs [Open-Meteo Terms](https://open-meteo.com/en/terms)

### Inferences
- **Request [unverified this session; standard documented parameters].** `https://api.open-meteo.com/v1/forecast?latitude=12.97&longitude=77.59&current=temperature_2m,precipitation,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,sunrise,sunset&timezone=Asia/Kolkata&forecast_days=7`. `weather_code` uses WMO codes (for example 61-65 rain, 95 thunderstorm). Air quality: `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=..&longitude=..&current=pm2_5,us_aqi`.
- **App behaviour.** If precipitation probability is above about 60%, down-rank walk, bike and auto, and recommend metro or cab. Cache per city per hour.

### Gaps
- None material for the demo.

## 4. Public transit data in India (GTFS, metro and bus fares)

### Takeaway
Delhi has official GTFS for buses (Open Transit Data). Bengaluru's BMTC GTFS is unofficial (community-built Vonter/bmtc-gtfs). For a 48-hour demo, seed metro station lists and fare slabs as JSON. Do not try to run full GTFS routing.

### Cited Findings
**Delhi**
- Delhi Open Transit Data (OTD) is run by the Transport Department, GNCTD, with IIIT-Delhi. It publishes static GTFS and real-time data and requires accepting its terms. — [OTD About](https://otd.delhi.gov.in/about)
- OTD real-time vehicle positions: `/api/realtime/VehiclePositions.pb?key=...`. A key requires registration. — [OTD Documentation](https://otd.delhi.gov.in/documentation)
- Delhi bus GTFS is also mirrored on Transitland. — [transit.land f-delhi~bus](https://www.transit.land/feeds/f-delhi~bus)
- Delhi Metro fares were revised on 25 Aug 2025, the first revision in about 8 years. Minimum went from ₹10 to ₹11 and maximum from ₹60 to ₹64. Increases are ₹1 to ₹4, and up to ₹5 on the Airport Express line. — [Outlook India](https://www.outlookindia.com/national/delhi-metro-fare-hike-2025-new-minimum-and-maximum-ticket-prices-effective-25-august); [The Week](https://www.theweek.in/news/india/2025/08/25/delhi-metro-fare-hike-minimum-ticket-price-now-is-11-check-full-details-here.html)
- Delhi Metro slabs reported: 0-2 km ₹11, 2-5 km ₹21, 5-12 km ₹32, 21-32 km ₹54, above 32 km ₹64. Sundays and national holidays: up to 5 km ₹11, above 32 km ₹54. The intermediate slabs come from only one or two reports, so verify them against the DMRC chart. — [Asianet Newsable](https://newsable.asianetnews.com/india/delhi-metro-fare-hike-august-2025-revised-rates-new-slabs-articleshow-stnxmip); [Business Today](https://www.businesstoday.in/india/story/delhi-metro-fare-hike-dmrc-increases-prices-by-up-to-rs-4-from-aug-25-check-details-490867-2025-08-25)

**Bengaluru**
- BMTC: an OSM wiki discussion says BMTC provides no official GTFS dataset. — [OSM wiki Talk:Bengaluru/Buses](https://wiki.openstreetmap.org/wiki/Talk:Bengaluru/Buses)
- Unofficial GTFS `Vonter/bmtc-gtfs`, built from the Namma BMTC app:
  - It includes only routes with live tracking.
  - Timetables and stop timings are "particularly unreliable".
  - The Mobility Database lists it with about 4,381 routes, plus shapes and fares.
  — [Mobility Database mdb-2595](https://mobilitydatabase.org/feeds/gtfs/mdb-2595); [bmtc-gtfs mirror](https://gh.r-mj.com/Vonter/bmtc-gtfs)
- BMTC and BMRCL shared GTFS data for a mobility challenge. No public download link was found. — [Deccan Herald](https://deccanherald.com/india/karnataka/bengaluru/in-historic-first-namma-metro-bmtc-open-up-their-data-to-help-public-transport-users-in-bengaluru-3160955)
- BMTC GTFS for Karnataka is also on the TUMI data hub, and bus stops and routes are on OpenCity. — [TUMI hub](https://hub.tumidata.org/dataset/gtfs-bengaluru/resource/af769c9a-b2b1-45b8-b1af-7c9d71840c35); [OpenCity](https://data.opencity.in/dataset/bengaluru-bus-stops-and-routes)
- Namma Metro revision of 9 Feb 2025: maximum fare went from ₹60 to ₹90, minimum stayed ₹10, with 10 distance zones. After public backlash (13-14 Feb 2025) the hike was capped at 71.43% and anomalous fares were cut. — [Deccan Herald](https://www.deccanherald.com/india/karnataka/bengaluru/public-backlash-forces-namma-metro-to-revise-fares-hike-capped-at-7143-3404005); [TNM](https://www.thenewsminute.com/karnataka/metro-travel-in-bengaluru-to-get-costlier-with-5-fare-revision-starting-feb-9)
- Namma Metro pre-2026 slabs reported: 0-2 km ₹10, 2-4 km ₹20, 4-6 km ₹30, up to a maximum of ₹90. — [Storyboard18](https://storyboard18.com/trending/bengaluru-metro-fares-set-to-rise-again-travel-likely-to-cost-nearly-double-delhi-metro-87847.html)
- An annual automatic 5% revision was announced effective 9 Feb 2026: 0-2 km ₹11, 2-4 km ₹21, and the maximum (beyond 25 km) from ₹90 to ₹95. — [OneIndia](https://www.oneindia.com/bengaluru/bmrcl-to-announce-revised-namma-metro-fares-today-hike-effective-february-9-7988743.html); [ThePrint](https://theprint.in/india/bengaluru-metro-fare-to-go-up-from-feb-9/2846432)
- **Conflict:** one source (dated 8 Feb 2026) says the 2026 hike was "kept on hold till further orders". — [Trayaan](https://www.trayaan.com/2026/02/bengaluru-metro-train-fares-to-be-hiked-from-9-february-2026-details.html?m=1)

**Bhubaneswar**
- Mo Bus, run by the Capital Region Urban Transport (CRUT), states that standard fares for AC and non-AC buses start at ₹5. — [CRUT Mo Bus](https://www.capitalregiontransport.in/transit-services/mo-bus)
- Fares were rounded to multiples of ₹5 (₹5, 10, 15, 20...) in the 2019 revision. — [OrissaPOST](https://www.orissapost.com/crut-reduces-mo-bus-fares); [OdishaBytes](https://odishabytes.com/mo-bus-fares-slashed/)
- Daily pass: ₹40 non-AC, ₹60 AC. 15-day pass: ₹320 / ₹480. These figures are tied to the fare revision effective 1 Dec 2019. — [CRUT Mo Bus Pass](https://www.capitalregiontransport.in/mo-bus-pass)
- A third-party page gives a maximum of about ₹45 to ₹65. Its date is unclear. — [Housing.com](https://housing.com/news/mo-bus-route-fares-map-pass-and-other-information/)

### Inferences
- **Seed structure.** `metro_fares.json` keyed by city with `[{maxKm, fare}]` slabs:
  - Delhi: 2→11, 5→21, 12→32, 21→43 (the 12-21 km value is not confirmed; the 2017 value was ₹40, so +₹3 gives 43 as an estimate), 32→54, ∞→64.
  - Bengaluru: 2→11, 4→21, 6→32 (est.), ... ∞→95. To be safe, label it "approx., verify with BMRCL" or use the 2025 table with a ₹90 maximum.
- **Metro distance.** Compute it as straight-line or route distance between the nearest stations, using OSM `railway=station` + `station=subway` via Overpass, or a seeded station list.
- **Bus fare model** (approximate, flagged as estimated): BMTC/DTC-style ₹5 to ₹10 minimum, plus about ₹1 to ₹2 per km, capped around ₹30 for non-AC and higher for AC. Delhi DTC buses are free for women (pink ticket) **[unverified this session]**.
- **Mumbai.** Not covered in fresh searches. Seed it as estimated: BEST bus minimum about ₹5 to ₹10, and Mumbai Metro Line 1 about ₹10 to ₹40 **[unverified]**.

### Gaps
- No official Delhi Metro or BMRCL machine-readable fare API found. The DMRC and BMRCL apps and websites have fare calculators, but no public API was confirmed.
- No confirmed Kochi Metro GTFS link (it was historically published as an early Indian GTFS feed, but not verified this session). No Bhubaneswar GTFS found.
- Status of the Namma Metro Feb 2026 revision: conflicting reports.

## 5. Auto-rickshaw and cab fare formulas

### Takeaway
Official meter tariffs are known for Bengaluru (₹36 for the first 2 km plus ₹18/km, from 1 Aug 2025) and Delhi (₹30 for the first 1.5 km plus ₹11/km, from Jan 2023). Cab aggregator surge is legally capped at 2x the state base fare (MVAG 2025). Cab per-km figures should be shown as estimated ranges.

### Cited Findings
- **Bengaluru auto** (RTA Bangalore Urban, announced 14 Jul 2025, effective 1 Aug 2025, within BBMP limits):
  - Minimum ₹36 for the first 2 km (was ₹30), then ₹18 per km (was ₹15).
  - Night (10 pm-5 am): 1.5x the fare.
  - Meters had to be updated by 31 Oct 2025.
  - Some reports say the base distance is 1.9 km.
  — [ThePrint](https://theprint.in/india/minimum-auto-fare-in-bengaluru-hiked-to-rs-36-for-first-2-kms-from-aug-1/2690204); [Deccan Herald](https://www.deccanherald.com/india/karnataka/bengaluru/auto-fares-in-bengaluru-to-increase-after-nearly-4-years-3609392); [Goodreturns](https://www.goodreturns.in/news/bangalore-auto-rickshaw-fare-hike-from-august-1-minimum-charges-raised-night-fare-surcharge-extra-ch-1442749.html)
- Bengaluru waiting charge: first 5 minutes free, then ₹10 per 15 minutes. This is a single source with an inconsistent date. — [India TV](https://www.indiatvnews.com/karnataka/bengaluru-auto-rickshaw-fare-hiked-here-what-you-will-pay-now-latest-updates-2025-07-15-998900)
- Commuters report that meters are rarely used in practice. — [Deccan Herald](https://www.deccanherald.com/amp/story/india%2Fkarnataka%2Fbengaluru%2Fauto-fares-up-by-rs-6-pointless-no-one-uses-meters-say-commuters-3634087)
- **Delhi auto** (notified Jan 2023):
  - ₹30 for the first 1.5 km (was ₹25), then ₹11 per km (was ₹9.50).
  - Night (11 pm-5 am): +25%.
  - Waiting: ₹0.75 per minute. Large luggage: ₹10 per piece.
  - No later revision was found. The Delhi Tourism page still shows obsolete rates.
  — [ThePrint](https://theprint.in/india/delhi-government-raises-auto-taxi-fares-rs-11-per-km-for-autos-rs-20-for-ac-taxis-beyond-initial-charges/1309382); [Business Today](https://www.businesstoday.in/amp/latest/story/auto-and-taxi-fares-hiked-in-delhi-check-new-rates-359828-2023-01-11); [Delhi Tourism (outdated)](https://www.delhitourism.gov.in/delhitourism/itinerary/autos.jsp)
- **Delhi taxi** (same Jan 2023 notification): ₹20 per km for AC taxis beyond the initial charge. — [ThePrint](https://theprint.in/india/delhi-government-raises-auto-taxi-fares-rs-11-per-km-for-autos-rs-20-for-ac-taxis-beyond-initial-charges/1309382)
- **Motor Vehicle Aggregator Guidelines 2025** (MoRTH, July 2025):
  - Surge up to 2x the base fare (was 1.5x). Off-peak fares at least 50% of base.
  - The base fare is the fare the state notified for the vehicle category.
  - Driver cancellation penalty: 10% of fare, capped at ₹100.
  - Dead-mileage charge only if pickup is within 3 km.
  — [Business Standard](https://www.business-standard.com/india-news/cab-aggregators-surge-pricing-rapido-uber-ola-125070200228_1.html); [MoRTH MVAG 2025 PDF](https://morth.gov.in/sites/default/files/circulars_document/MV-Aggregators-Guidelines-2025%20-%20English%20and%20Hindi.pdf)
- Karnataka contests the surge clause under Section 67 of the MV Act. Karnataka banned bike taxis from 16 Jun 2025 following a High Court ruling. — [Deccan Herald](https://www.deccanherald.com/india/karnataka/centres-guidelines-on-bike-taxis-not-binding-will-impact-drivers-karnataka-transport-federation-3615007)
- **Odisha:** the state stage-carriage (intercity) ordinary bus maximum is 92 paise per km. This is not city auto. — [Odisha Transport notification](https://odishatransport.gov.in/Application/uploadDocuments/Notification/Rules_1636201119.PDF)

### Inferences
- **Formula.** `fare = base + max(0, km - baseKm) * perKm`, then × night multiplier, plus waiting at ₹/min × (traffic-adjusted time − free-flow time).
  - Bengaluru auto: base 36, baseKm 2, perKm 18, night 1.5.
  - Delhi auto: base 30, baseKm 1.5, perKm 11, night 1.25.
  - Bhubaneswar and Mumbai: mark as estimated. Mumbai auto is roughly ₹26 minimum for 1.5 km plus about ₹17/km **[unverified, approx. 2025 MMRTA]**. Bhubaneswar autos are largely unmetered or negotiated, so use about ₹30 minimum plus ₹15/km **[estimate, no source]**.
- **Cab (app) estimate** (label it "estimate"): sedan about ₹50 to ₹100 base plus ₹14 to ₹22/km plus ₹1 to ₹2/min. Show low and high bands, and apply a surge factor of 1.0 to 2.0 (2.0 is the MVAG cap) in peak hours. Bike taxi: about ₹25 base plus ₹6 to ₹10/km, with the note that bike taxis are banned in Karnataka. None of these aggregator rates are published officially, so present them as ranges.

### Gaps
- No current Karnataka, Delhi or Odisha state-notified app-cab base fare per km was found.
- No official Bhubaneswar auto tariff was found.
- No Uber/Ola published rate cards were found.

## 6. Average speeds and traffic multipliers

### Takeaway
TomTom 2025 puts peak-hour car speeds at about 13 to 17 km/h in Bengaluru, about 19 to 21.5 km/h in Delhi and about 21 km/h in Mumbai. Use these speeds to build time-of-day multipliers applied to OSRM free-flow durations.

### Cited Findings
- **Bengaluru 2025** (TomTom): congestion 74.4%. 4.2 km in 15 minutes at peak, which is 16.6 km/h. Rush-hour average 13.9 km/h by another metric. Evening rush 13.2 km/h over 10 km, morning 14.6 km/h. Ranked 2nd most congested city globally. — [Down To Earth](https://www.downtoearth.org.in/urbanisation/bengaluru-kolkata-among-worlds-slowest-cities-as-india-ranks-high-on-congestion-index); [TomTom Bengaluru](https://www.tomtom.com/traffic-index/bengaluru-traffic)
- Bengaluru Traffic Police dispute these figures: their rush-hour average is 18.2 km/h against TomTom's 15.8 km/h. — [Deccan Herald](https://www.deccanherald.com/india/karnataka/bengaluru/slow-traffic-bengaluru-cops-counter-tomtom-traffic-index-survey-numbers-3902490)
- **Delhi 2025:** congestion 60.2%, 104 hours lost per year, rush-hour average about 21.5 km/h, evening peak 18.9 km/h. — [Deccan Herald](https://www.deccanherald.com/india/india-second-most-congested-country-in-asia-delhi-third-among-metro-cities-in-nation-study-3871530)
- **Mumbai 2025:** average speed 20.8 km/h, 126 hours lost per year. — [Down To Earth](https://www.downtoearth.org.in/urbanisation/bengaluru-kolkata-among-worlds-slowest-cities-as-india-ranks-high-on-congestion-index)

### Inferences
- **Suggested seeded speeds** (km/h, peak / off-peak; estimates derived from the above):

  | Mode | Bengaluru | Delhi | Mumbai | Bhubaneswar |
  |---|---|---|---|---|
  | Car / cab | 14 / 25 | 19 / 30 | 20 / 28 | about 22 / 30 |
  | Auto | similar to car, minus about 5% | | | |
  | Bus | about 10 to 12 plus dwell | | | |
  | Metro in-vehicle | about 32 to 35 | | | |
  | Walk | 4.5 to 5 | | | |
  | Bicycle | 12 to 15 | | | |
  | Two-wheeler / bike taxi | about 1.2 to 1.3x car speed in congestion | | | |

  - Bhubaneswar has no TomTom data, so its figures are an assumption.
  - Metro: add about 5 to 8 minutes of access, wait and egress time, plus walking legs to stations.
- **Traffic multiplier on OSRM duration:** 1.0 (late night), 1.3 (midday), 1.8 to 2.2 (8-11 am and 5-9 pm, Bengaluru), 1.6 to 1.9 (Delhi and Mumbai peaks). These are heuristics calibrated so that free-flow speed (about 30 to 35 km/h) divided by the multiplier gives the TomTom peak speed.

### Gaps
- No Bhubaneswar traffic index.
- No official bus operating-speed figures were found this session.

## 7. Carbon emission factors (CO2 per passenger-km, India)

### Takeaway
India-specific per-passenger-km factors are scattered. Use: city bus about 15 g/pkm (India GHG Program 2015), auto about 78 g/pkm and taxi about 85 g/pkm (Mumbai life-cycle study). Walk and bike are 0. Metro is low and grid-dependent; it is an estimate, not sourced in this session.

### Cited Findings
- India GHG Program road transport paper (v1.0, 2015, draft for stakeholder consultation): intracity bus 0.015161 kg CO2 per passenger-km, which is about 15.2 g/pkm. Not applicable to BRTS or intercity. — [India GHG Program Road Transport Technical Paper](https://indiaghgp.org/sites/default/files/Road%20Transport%20Technical%20Paper.pdf)
- Mumbai life-cycle study (g CO2-eq per passenger-km travelled): auto-rickshaw 78, taxi 85, public bus transport 17.2. Tailpipe is about 75 to 78% of each. — [Springer, Clean Tech & Env Policy 2019](https://link.springer.com/doi/10.1007/s10098-018-01661-1)
- ITF/OECD India LCA: metro has the lowest operating emissions but high embodied emissions, and per-pkm emissions fall as ridership rises. — [ITF-OECD LCA passenger transport India](https://www.itf-oecd.org/sites/default/files/docs/life-cycle-assessment-passenger-transport-india.pdf)
- TERI publishes a Delhi per-passenger emission by mode sheet. Its contents were not extracted this session. — [TERI PDF](https://teriin.org/sites/default/files/transport/Per_passenger_emission_in_Delhi_Different_Modes.pdf)

### Inferences
- **Badge factors (g CO2/pkm):** walk 0, cycle 0, metro about 20 to 30 (estimate), bus 15 to 17, auto 78, cab (solo) 85 to 130 (taxi LCA is 85; the solo private-car tailpipe estimate of about 120 to 130 is unverified), two-wheeler about 35 to 45 (unverified).
- Show "Saved X g vs cab" and label factors with sources in a tooltip.

### Gaps
- No verified India metro g/pkm value was found.
- No verified two-wheeler or private-car g/pkm value was found.
- India GHG Program factors date from 2015.

## 8. Map rendering: OSM tiles, Leaflet, MapLibre, OpenFreeMap, MapTiler

### Takeaway
Use MapLibre GL JS with OpenFreeMap: no key, no request limits, OSM attribution. Or use Leaflet with tile.openstreetmap.org for light demo traffic, with attribution, a valid Referer and no bulk or prefetch.

### Cited Findings
- The OSMF tile policy covers the Standard raster tiles from tile.openstreetmap.org. Heavy users must run their own servers or use third parties. Requests without a Referer may be blocked ("Referer is required"). Bulk downloading is prohibited. Vector tiles from vector.openstreetmap.org have a separate policy. — [OSMF Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/); [OSM wiki Tile usage policy](https://wiki.openstreetmap.org/wiki/Tile_usage_policy); [OSMF Vector Tile Policy](https://operations.osmfoundation.org/policies/vector/) (via search extracts)
- OpenFreeMap public instance: free, "no limits on the number of map views or requests", with no registration, API keys or cookies. — [openfreemap.org](https://openfreemap.org); [GitHub hyperknot/openfreemap](https://www.github.com/hyperknot/openfreemap)
- MapTiler free plan:
  - Monthly session and request limits; exceeding them can suspend the service.
  - Non-commercial use and commercial R&D only.
  - The exact free quota was not confirmed this session.
  — [MapTiler Cloud Terms](https://www.maptiler.com/terms/cloud/); [MapTiler plans](https://www.maptiler.com/cloud/plans)

### Inferences
- **MapLibre [style URL unverified this session].** `new maplibregl.Map({container:'map', style:'https://tiles.openfreemap.org/styles/liberty', center:[77.59,12.97], zoom:12})`. Other styles: `bright` and `positron`.
- **Leaflet.** `L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'&copy; OpenStreetMap contributors'})`. Leave the Referer on; it is sent by default in browsers.
- Draw OSRM GeoJSON routes as colour-coded layers per mode.

### Gaps
- Current MapTiler free quota numbers.

## 9. Indian Railways train status data

### Takeaway
There is no official free public Indian Railways API. Third-party APIs (RapidAPI IRCTC listings, RailRadar, scrapers) are keyed, of unknown reliability, and may break. For the demo, **seed or fake train status** (a few train numbers with a schedule and a randomised delay).

### Cited Findings
- eRail.in Indian Railways API is "not currently available" on RapidAPI. — [RapidAPI blog directory](https://rapidapi.com/blog/directory/erailin-indian-railways)
- Open-source trackers rely on third-party RapidAPI listings (for example "irctc1"). Their status and pricing were not verified. — [GitHub Real-Time-Train-Tracker-INDIA](https://github.com/DeepakS-Github/Real-Time-Train-Tracker-INDIA)
- The npm `railway-api` wrapper requires a third-party API key. — [npm railway-api](https://npmjs.com/package/railway-api)
- RailRadar offers a REST API with crowdsourced data, claiming 200,000+ monthly users (a vendor claim). — [RailRadar docs](https://railradar.in/docs)
- An Apify scraper claims to provide live status without IRCTC login. Scrapers are fragile. — [Apify](https://apify.com/jungle_synthesizer/indian-railways-timetable-scraper.md)

### Inferences
- Seed a `trains.json` with 5 to 10 trains per city pair, for example Bengaluru-Bhubaneswar, Delhi-Mumbai. Generate "live" delays client-side and label them "simulated".

### Gaps
- No uptime or reliability data for any train API.
- No official Indian Railways API (NTES has no public API) was found.
