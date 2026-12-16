#!/usr/bin/env node
/**
 * Road-data audit for the committed OSRM cache (data/cache/osrm/<city>.json) against each
 * city's seeded landmarks (data/seed/<city>/landmarks.json). [SF04]
 *
 * Offline (default, no network, reproducible):
 *   node scripts/semifinal-road-audit.mjs            # Markdown summary on stdout
 *   node scripts/semifinal-road-audit.mjs --json     # full machine-readable findings
 *   Exit code 1 when a hard error is found (bad JSON, duplicate key, orphan key,
 *   non-finite or non-positive value, minutes < 0.1).
 *
 * Network (opt-in, OSRM public server, one request per city, >= 1.1 s apart):
 *   node scripts/semifinal-road-audit.mjs --snap [city ...]
 *     One table request per city; prints how far OSRM moved each landmark to reach a road
 *     (the "snap" distance). Writes nothing.
 *   node --experimental-strip-types scripts/semifinal-road-audit.mjs --fill <city>
 *     One table request through osrmTable() in src/lib/geo/osrm.ts; adds ONLY missing
 *     directed pairs that OSRM routed and that pass the plausibility checks below. Existing
 *     keys, their order and formatting are untouched; new keys are appended. Never writes a
 *     reverse journey, a ferry segment or an estimated distance.
 *
 * Flags are review prompts, not proof: a short leg usually means OSRM snapped a landmark
 * that has no road access (island, ghat, hilltop) to the nearest road.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SEED_DIR = join(ROOT, "data/seed");
const CACHE_DIR = join(ROOT, "data/cache/osrm");
const USER_AGENT = "SmartJourneyAI-semifinal/1.0";
const OSRM = (process.env.OSRM_BASE_URL || "https://router.project-osrm.org").replace(/\/+$/, "");

// Plausibility thresholds (review flags).
const SHORT_MIN_STRAIGHT_KM = 1; // only judge legs at least this long in a straight line
const SHORT_RATIO = 0.8; // road km below 80% of the straight line is physically impossible
const DETOUR_RATIO = 3.5; // road km above 3.5x straight line (and > 3 km extra) is unusual
const MAX_KMH = 90; // average free-flow speed above this is implausible inside a city region
const MIN_KMH = 4; // below walking pace for a car leg
const ASYM_RATIO = 1.5; // forward/reverse km ratio worth a look (one-way streets are legit)
const ASYM_MIN_DIFF_KM = 2;
const COLOCATED_KM = 0.05; // route.ts answers 0 km below this, so the cache is never read
const FAR_FROM_CENTRE_KM = 80;
const SNAP_WARN_M = 250;

const R_KM = 6371.0088;
const rad = (d) => (d * Math.PI) / 180;
export function haversineKm(a, b) {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * R_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

const round = (n, d) => Math.round(n * 10 ** d) / 10 ** d;
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

export function cities() {
  return readdirSync(SEED_DIR).filter((c) => !c.startsWith(".")).sort();
}

function readCity(city) {
  const landmarks = JSON.parse(readFileSync(join(SEED_DIR, city, "landmarks.json"), "utf8"));
  const cachePath = join(CACHE_DIR, `${city}.json`);
  const text = readFileSync(cachePath, "utf8");
  return { landmarks, cachePath, text, cache: JSON.parse(text) };
}

/** Keys that occur more than once inside "routes" (JSON.parse silently keeps the last). */
function duplicateKeys(text) {
  const seen = new Map();
  for (const m of text.matchAll(/^\s*"([^"]+__[^"]+__[a-z]+)"\s*:/gm)) seen.set(m[1], (seen.get(m[1]) ?? 0) + 1);
  return [...seen].filter(([, n]) => n > 1).map(([k]) => k);
}

/** Pure audit of one city. */
export function auditCity(city, { landmarks, text, cache }) {
  const routes = cache.routes ?? {};
  const byId = new Map();
  const dupLandmarkIds = [];
  for (const l of landmarks) {
    if (byId.has(l.id)) dupLandmarkIds.push(l.id);
    byId.set(l.id, l);
  }
  const errors = [];
  const coordAnomalies = [];
  const finite = (l) => Number.isFinite(l.lat) && Number.isFinite(l.lon);
  const good = landmarks.filter(finite);
  for (const l of landmarks) {
    if (!finite(l)) coordAnomalies.push({ id: l.id, issue: "non-finite coordinate" });
    else if (l.lat < 6 || l.lat > 37.5 || l.lon < 68 || l.lon > 98) coordAnomalies.push({ id: l.id, issue: "outside India bounding box" });
  }
  const centre = { lat: median(good.map((l) => l.lat)), lon: median(good.map((l) => l.lon)) };
  for (const l of good) {
    const d = haversineKm(centre, l);
    if (d > FAR_FROM_CENTRE_KM) coordAnomalies.push({ id: l.id, issue: `${round(d, 1)} km from the city's median point` });
  }
  const colocated = [];
  for (let i = 0; i < good.length; i++) for (let j = i + 1; j < good.length; j++) {
    const d = haversineKm(good[i], good[j]);
    if (d < COLOCATED_KM) colocated.push({ a: good[i].id, b: good[j].id, metres: Math.round(d * 1000) });
  }

  const orphanKeys = [];
  const badValues = [];
  for (const [key, v] of Object.entries(routes)) {
    const [from, to, profile, extra] = key.split("__");
    if (!byId.has(from) || !byId.has(to) || from === to || profile !== "driving" || extra !== undefined) orphanKeys.push(key);
    const km = v?.km;
    const minutes = v?.minutes;
    if (!Number.isFinite(km) || !Number.isFinite(minutes) || km <= 0 || minutes < 0.1) badValues.push({ key, km, minutes });
  }

  const ids = [...byId.keys()];
  const possible = ids.length * (ids.length - 1);
  const missing = [];
  const shortLegs = [];
  const longDetours = [];
  const speed = [];
  const asymmetry = [];
  let covered = 0;
  for (const a of ids) for (const b of ids) {
    if (a === b) continue;
    const v = routes[`${a}__${b}__driving`];
    const straight = haversineKm(byId.get(a), byId.get(b));
    if (!v) {
      missing.push({ from: a, to: b, straightKm: round(straight, 3), colocated: straight < COLOCATED_KM });
      continue;
    }
    covered++;
    if (straight >= SHORT_MIN_STRAIGHT_KM && v.km < SHORT_RATIO * straight) {
      shortLegs.push({ from: a, to: b, km: v.km, straightKm: round(straight, 3), ratio: round(v.km / straight, 2) });
    }
    if (straight > 0.2 && v.km > DETOUR_RATIO * straight && v.km - straight > 3) {
      longDetours.push({ from: a, to: b, km: v.km, straightKm: round(straight, 3), ratio: round(v.km / straight, 1) });
    }
    const kmh = v.minutes > 0 ? v.km / (v.minutes / 60) : Infinity;
    if (kmh > MAX_KMH || kmh < MIN_KMH) speed.push({ from: a, to: b, km: v.km, minutes: v.minutes, kmh: round(kmh, 1) });
    const r = routes[`${b}__${a}__driving`];
    if (r && a < b) {
      const ratio = Math.max(v.km, r.km) / Math.min(v.km, r.km);
      if (ratio > ASYM_RATIO && Math.abs(v.km - r.km) > ASYM_MIN_DIFF_KM) {
        asymmetry.push({ a, b, forwardKm: v.km, reverseKm: r.km, ratio: round(ratio, 2) });
      }
    }
  }
  const dupKeys = duplicateKeys(text);
  if (dupKeys.length) errors.push(`duplicate cache keys: ${dupKeys.join(", ")}`);
  if (dupLandmarkIds.length) errors.push(`duplicate landmark ids: ${dupLandmarkIds.join(", ")}`);
  if (orphanKeys.length) errors.push(`${orphanKeys.length} cache keys do not match two distinct landmarks`);
  if (badValues.length) errors.push(`${badValues.length} non-finite, non-positive or < 0.1 min values`);
  if (coordAnomalies.some((c) => c.issue === "non-finite coordinate")) errors.push("non-finite landmark coordinates");

  return {
    city,
    landmarks: ids.length,
    possible,
    cachedKeys: Object.keys(routes).length,
    covered,
    missing,
    // A co-located pair never reads the cache (route.ts returns 0 km), so it is not a fallback.
    fallbackPairs: missing.filter((m) => !m.colocated),
    duplicateKeys: dupKeys,
    duplicateLandmarkIds: dupLandmarkIds,
    orphanKeys,
    badValues,
    coordAnomalies,
    colocated,
    shortLegs,
    longDetours,
    speed,
    asymmetry,
    errors,
  };
}

export function auditAll(only = cities()) {
  return only.map((c) => auditCity(c, readCity(c)));
}

function markdown(results) {
  const out = [];
  const sum = (f) => results.reduce((n, r) => n + f(r), 0);
  out.push("| City | Landmarks | Possible pairs | Cached keys | Missing | Fallback pairs | Short | Detour | Speed | Asym. | Co-located | Errors |");
  out.push("|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|");
  for (const r of results) {
    out.push(`| ${r.city} | ${r.landmarks} | ${r.possible} | ${r.cachedKeys} | ${r.missing.length} | ${r.fallbackPairs.length} | ${r.shortLegs.length} | ${r.longDetours.length} | ${r.speed.length} | ${r.asymmetry.length} | ${r.colocated.length} | ${r.errors.length} |`);
  }
  out.push(`| **Total** | ${sum((r) => r.landmarks)} | ${sum((r) => r.possible)} | ${sum((r) => r.cachedKeys)} | ${sum((r) => r.missing.length)} | ${sum((r) => r.fallbackPairs.length)} | ${sum((r) => r.shortLegs.length)} | ${sum((r) => r.longDetours.length)} | ${sum((r) => r.speed.length)} | ${sum((r) => r.asymmetry.length)} | ${sum((r) => r.colocated.length)} | ${sum((r) => r.errors.length)} |`);
  const section = (title, rows, fmt) => {
    const all = results.flatMap((r) => rows(r).map((x) => `- ${r.city}: ${fmt(x)}`));
    out.push("", `### ${title} (${all.length})`, "", ...(all.length ? all : ["- none"]));
  };
  section("Errors", (r) => r.errors, (e) => e);
  section("Missing pairs that fall back to haversine", (r) => r.fallbackPairs, (m) => `${m.from} -> ${m.to} (${m.straightKm} km straight)`);
  section("Missing pairs that are co-located (< 50 m, answered as 0 km)", (r) => r.missing.filter((m) => m.colocated), (m) => `${m.from} -> ${m.to}`);
  section("Co-located landmarks (< 50 m apart)", (r) => r.colocated, (c) => `${c.a} / ${c.b} (${c.metres} m)`);
  section("Coordinate anomalies", (r) => r.coordAnomalies, (c) => `${c.id}: ${c.issue}`);
  section(`Short legs (road < ${SHORT_RATIO * 100}% of straight line, straight >= ${SHORT_MIN_STRAIGHT_KM} km)`, (r) => r.shortLegs, (s) => `${s.from} -> ${s.to}: ${s.km} km road vs ${s.straightKm} km straight (x${s.ratio})`);
  section(`Long detours (road > ${DETOUR_RATIO}x straight line)`, (r) => r.longDetours, (s) => `${s.from} -> ${s.to}: ${s.km} km road vs ${s.straightKm} km straight (x${s.ratio})`);
  section(`Implausible average speed (< ${MIN_KMH} or > ${MAX_KMH} km/h)`, (r) => r.speed, (s) => `${s.from} -> ${s.to}: ${s.km} km in ${s.minutes} min (${s.kmh} km/h)`);
  section(`Asymmetric pairs (ratio > ${ASYM_RATIO} and > ${ASYM_MIN_DIFF_KM} km apart; retained)`, (r) => r.asymmetry, (a) => `${a.a} <-> ${a.b}: ${a.forwardKm} / ${a.reverseKm} km (x${a.ratio})`);
  return out.join("\n");
}

// ---------- network modes (opt-in) ----------

let lastRequest = 0;
async function politeFetch(url) {
  const wait = lastRequest + 1100 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastRequest = Date.now();
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url.slice(0, 80)}`);
  return res.json();
}

/** How far OSRM moved each landmark to put it on a drivable road (table "sources" waypoints). */
async function snap(city) {
  const { landmarks } = readCity(city);
  const coords = landmarks.map((l) => `${l.lon.toFixed(6)},${l.lat.toFixed(6)}`).join(";");
  const json = await politeFetch(`${OSRM}/table/v1/driving/${coords}?annotations=distance&destinations=0`);
  if (json.code !== "Ok") throw new Error(`OSRM ${json.code}`);
  return landmarks.map((l, i) => ({ id: l.id, snapM: Math.round(json.sources[i].distance), road: json.sources[i].name || "" }))
    .filter((s) => s.snapM >= SNAP_WARN_M);
}

/** Format a number the way the existing file does (Python json.dump keeps ".0"; JS drops it). */
function fmtNumber(n, pythonStyle) {
  const s = String(n);
  return pythonStyle && Number.isInteger(n) ? `${s}.0` : s;
}

async function fill(city) {
  const { osrmTable } = await import(pathToFileURL(join(ROOT, "src/lib/geo/osrm.ts")).href);
  process.env.GEOCODER_USER_AGENT = USER_AGENT;
  const data = readCity(city);
  const before = auditCity(city, data);
  const todo = before.fallbackPairs;
  if (!todo.length) return { city, drift: null, skipped: [], added: [] };
  const table = await osrmTable(data.landmarks, "driving", 30_000);
  if (!table) throw new Error("OSRM table request failed; nothing written.");
  const index = new Map(data.landmarks.map((l, i) => [l.id, i]));
  const added = [];
  const skipped = [];
  for (const m of todo) {
    const i = index.get(m.from);
    const j = index.get(m.to);
    const rawKm = table.km[i][j];
    const rawMin = table.minutes[i][j];
    if (rawKm === null || rawMin === null) { skipped.push({ ...m, reason: "OSRM found no route" }); continue; }
    const km = round(rawKm, 3);
    const minutes = round(rawMin, 1);
    const kmh = km / (minutes / 60);
    if (!(km > 0) || !(minutes >= 0.1)) { skipped.push({ ...m, reason: `degenerate ${km} km / ${minutes} min` }); continue; }
    if (m.straightKm >= SHORT_MIN_STRAIGHT_KM && km < SHORT_RATIO * m.straightKm) { skipped.push({ ...m, reason: `short leg ${km} km` }); continue; }
    if (kmh > MAX_KMH || kmh < MIN_KMH) { skipped.push({ ...m, reason: `implausible ${round(kmh, 1)} km/h` }); continue; }
    added.push({ key: `${m.from}__${m.to}__driving`, km, minutes });
  }
  // Drift check: how far today's OSRM answers are from the keys already committed (not rewritten).
  const drift = [];
  for (const [key, v] of Object.entries(data.cache.routes)) {
    const [from, to] = key.split("__");
    const km = table.km[index.get(from)]?.[index.get(to)];
    if (typeof km === "number") drift.push(Math.abs(km - v.km) / v.km);
  }
  drift.sort((a, b) => a - b);
  const driftSummary = drift.length ? {
    compared: drift.length,
    within1pct: drift.filter((d) => d <= 0.01).length,
    medianPct: round(drift[Math.floor(drift.length / 2)] * 100, 2),
    maxPct: round(drift[drift.length - 1] * 100, 1),
  } : null;
  if (added.length) {
    const { text } = data;
    const indent = /\n( +)"note"/.exec(text)[1];
    const pythonStyle = /"minutes": \d+\.0\n/.test(text) && !/"minutes": \d+\n/.test(text);
    const close = text.lastIndexOf(`\n${indent}}`);
    const entries = added.map(({ key, km, minutes }) => [
      `${indent.repeat(2)}"${key}": {`,
      `${indent.repeat(3)}"km": ${fmtNumber(km, pythonStyle)},`,
      `${indent.repeat(3)}"minutes": ${fmtNumber(minutes, pythonStyle)}`,
      `${indent.repeat(2)}}`,
    ].join("\n")).join(",\n");
    const next = `${text.slice(0, close)},\n${entries}${text.slice(close)}`;
    JSON.parse(next); // never write a broken file
    writeFileSync(data.cachePath, next);
  }
  return { city, drift: driftSummary, skipped, added };
}

async function main(argv) {
  const [mode, ...rest] = argv;
  if (mode === "--snap") {
    for (const c of rest.length ? rest : cities()) {
      const far = await snap(c);
      console.log(`${c}: ${far.length ? far.map((s) => `${s.id} ${s.snapM} m -> "${s.road}"`).join("; ") : `all landmarks within ${SNAP_WARN_M} m of a road`}`);
    }
    return 0;
  }
  if (mode === "--fill") {
    if (rest.length !== 1) throw new Error("--fill takes exactly one city");
    const r = await fill(rest[0]);
    console.log(JSON.stringify(r, null, 1));
    return 0;
  }
  const only = argv.filter((a) => !a.startsWith("--"));
  const results = auditAll(only.length ? only : undefined);
  console.log(argv.includes("--json") ? JSON.stringify(results, null, 1) : markdown(results));
  return results.some((r) => r.errors.length) ? 1 : 0;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  });
}
