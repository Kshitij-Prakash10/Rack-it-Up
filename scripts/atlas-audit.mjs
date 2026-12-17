import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

const root = new URL("../", import.meta.url);
const [baseline] = process.argv.slice(2);
const read = (path, revision) => JSON.parse(revision
  ? execFileSync("git", ["show", `${revision}:${path}`], { cwd: root, encoding: "utf8" })
  : readFileSync(new URL(path, root), "utf8"));

function audit(revision) {
  const { states } = read("data/india/atlas.json", revision);
  const cities = readdirSync(new URL("data/seed", root), { withFileTypes: true })
    .filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  const failures = [];
  const nearMatches = [];
  const totals = {
    pricedRegions: cities.length, landmarks: 0, plannerPlaces: 0, atlasDestinations: 0,
    linkedAtlasDestinations: 0, discoveryOnlyDestinations: 0,
  };
  const ids = new Set();
  const checked = (ok, message) => { if (!ok) failures.push(message); };
  const landmarkId = /^[a-z0-9_-]{1,64}$/;

  function validCoordinates(location) {
    return location.lat >= 6 && location.lat <= 37.5 && location.lon >= 68 && location.lon <= 98;
  }

  for (const city of cities) {
    const directory = `data/seed/${city}`;
    const landmarks = read(`${directory}/landmarks.json`, revision);
    const places = read(`${directory}/places.json`, revision);
    const cache = read(`data/cache/osrm/${city}.json`, revision);
    const byId = new Map(landmarks.map((landmark) => [landmark.id, landmark]));
    totals.landmarks += landmarks.length;
    totals.plannerPlaces += places.length;
    checked(byId.size === landmarks.length, `${city} contains duplicate landmark IDs`);
    checked(new Set(places.map((place) => place.id)).size === places.length, `${city} contains duplicate place IDs`);
    for (const [i, landmark] of landmarks.entries()) {
      checked(landmarkId.test(landmark.id) && validCoordinates(landmark), `${city}/${landmark.id} has an invalid ID or coordinates`);
      for (const other of landmarks.slice(i + 1)) {
        if (Math.hypot(landmark.lat - other.lat, landmark.lon - other.lon) < 0.00015) {
          nearMatches.push(`${city}: ${landmark.id} / ${other.id}`);
        }
      }
    }
    for (const place of places) {
      checked(byId.has(place.landmarkId) && place.durationMin > 0 && place.costInr >= 0, `${city}/${place.id} has invalid planning data`);
    }
    for (const [key, metrics] of Object.entries(cache.routes)) {
      const [from, to, profile] = key.split("__");
      checked(byId.has(from) && byId.has(to) && ["driving", "foot"].includes(profile) &&
        metrics.km >= 0 && metrics.minutes >= 0, `${city} has invalid cached route ${key}`);
    }
  }
  for (const state of states) {
    for (const destination of state.cities) {
      const key = `${state.id}/${destination.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
      checked(!ids.has(key) && validCoordinates(destination), `${key} has a duplicate ID or invalid coordinates`);
      ids.add(key);
      totals.atlasDestinations++;
      if (destination.live) {
        checked(cities.includes(destination.live), `${key} refers to missing pricing region ${destination.live}`);
        totals.linkedAtlasDestinations++;
      } else {
        totals.discoveryOnlyDestinations++;
      }
    }
  }
  return { totals, nearMatches, failures };
}

const current = audit();
console.log(JSON.stringify({ ...(baseline && { baseline: audit(baseline).totals }), current: current.totals, nearMatches: current.nearMatches }, null, 2));
if (current.failures.length) {
  console.error(current.failures.slice(0, 30).join("\n"));
  console.error(`${current.failures.length} data issues`);
  process.exitCode = 1;
}
