#!/usr/bin/env node
// Semifinal smoke test for SmartJourney AI. Plain Node 22, no dependencies.
//
//   node scripts/semifinal-smoke.mjs <baseUrl> [--json] [--strict] [--timeout <ms>]
//
// Runs named journeys against /api/health, /api/parse, /api/plan, /api/transport and
// /api/landmarks and prints PASS / FAIL per check with a reason. Exits 1 when any check
// fails. Checks listed in KNOWN_FAILING describe behaviour we expect once open fixes land:
// while they fail they print KNOWN-FAIL and don't change the exit code; when one starts
// passing it prints XPASS so you can flip it out of the list. --strict treats them as
// ordinary checks. The script only sends GETs and normal POSTs to public APIs, at most
// 2 requests per second, with a timeout on every request.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Checks that encode the review's expected behaviour and fail on the 4d5f9f9 base. */
const KNOWN_FAILING = new Set([
  "intercity.hyderabad-varanasi.plans-varanasi", // SF01 (passes on the rule-based fallback; prod LLM picked Hyderabad)
  "unsupported.surat-alone.rejected", // SF01
  "start-time.5pm.departs-after-17", // SF02
  "sightseeing.bannerghatta-1day.more-than-one-transfer", // SF01 + SF02
]);

const MIN_GAP_MS = 500; // ≤ 2 requests per second
const DEFAULT_TIMEOUT_MS = 30_000;
const PLAN_TIMEOUT_MS = 65_000; // /api/plan has maxDuration 60

// ---------- arguments ----------

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const timeoutIdx = args.indexOf("--timeout");
const timeoutOverride = timeoutIdx >= 0 ? Number(args[timeoutIdx + 1]) : null;
const positional = args.filter((a, i) => !a.startsWith("--") && !(timeoutIdx >= 0 && i === timeoutIdx + 1));
const asJson = flags.has("--json");
const strict = flags.has("--strict");

if (positional.length !== 1 || flags.has("--help") || (timeoutOverride !== null && !(timeoutOverride > 0))) {
  console.error("usage: node scripts/semifinal-smoke.mjs <baseUrl> [--json] [--strict] [--timeout <ms>]");
  process.exit(2);
}
let baseUrl;
try {
  baseUrl = new URL(positional[0]).origin;
} catch {
  console.error(`not a URL: ${positional[0]}`);
  process.exit(2);
}

// ---------- city list (kept in sync with the frozen schema) ----------

function loadCities() {
  const here = dirname(fileURLToPath(import.meta.url));
  const enums = readFileSync(join(here, "..", "src", "lib", "schemas", "enums.ts"), "utf8");
  const m = enums.match(/export const City = z\.enum\(\[([^\]]*)\]\)/);
  if (!m) throw new Error("could not read the City enum from src/lib/schemas/enums.ts");
  return [...m[1].matchAll(/"([a-z_]+)"/g)].map((x) => x[1]);
}

// ---------- HTTP with self rate-limit and timeout ----------

let lastRequestAt = 0;
let requestCount = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Returns { status, json, error }. Never throws. */
async function call(method, path, body, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const wait = lastRequestAt + MIN_GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastRequestAt = Date.now();
  requestCount += 1;
  const ms = timeoutOverride ?? timeoutMs;
  try {
    const res = await fetch(baseUrl + path, {
      method,
      headers: { accept: "application/json", ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(ms),
      redirect: "follow",
    });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      return { status: res.status, json: null, error: `non-JSON response (${text.slice(0, 80).replace(/\s+/g, " ")})` };
    }
    return { status: res.status, json, error: null };
  } catch (err) {
    const name = err?.name === "TimeoutError" ? `timed out after ${ms} ms` : String(err?.cause?.code ?? err?.message ?? err);
    return { status: 0, json: null, error: name };
  }
}

const describeFailure = (r) =>
  r.error ? r.error : `HTTP ${r.status}${r.json?.error ? ` ${r.json.error.code}: ${String(r.json.error.message).slice(0, 120)}` : ""}`;

// ---------- results ----------

const results = [];

function record(id, ok, reason) {
  const known = KNOWN_FAILING.has(id) && !strict;
  const status = ok ? (known ? "XPASS" : "PASS") : known ? "KNOWN-FAIL" : "FAIL";
  results.push({ id, status, reason });
  if (!asJson) console.log(`${status.padEnd(10)} ${id} — ${reason}`);
}

// ---------- assertions on API shapes ----------

const isInt = (n) => Number.isInteger(n);
const toMinutes = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** totals.totalInr = activities + transport; activities = Σ items × party; transport = Σ legs. */
function totalsProblem(it, partySize) {
  const t = it.totals;
  const nums = [t.activitiesInr, t.transportInr, t.totalInr, t.co2g, ...it.items.map((i) => i.estCostInr ?? 0), ...it.legs.map((l) => l.costInr)];
  if (!nums.every(isInt)) return "a total, item cost or leg cost is not an integer";
  const items = it.items.reduce((s, i) => s + (i.estCostInr ?? 0), 0) * Math.max(1, partySize);
  const legs = it.legs.reduce((s, l) => s + l.costInr, 0);
  if (t.activitiesInr !== items) return `activitiesInr ${t.activitiesInr} ≠ Σ items ${items}`;
  if (t.transportInr !== legs) return `transportInr ${t.transportInr} ≠ Σ legs ${legs}`;
  if (t.totalInr !== t.activitiesInr + t.transportInr) return `totalInr ${t.totalInr} ≠ ${t.activitiesInr} + ${t.transportInr}`;
  return null;
}

/** Priced plans must carry the "~₹ est." warning and flag at least one estimated cost. */
function labelProblem(it) {
  if (it.totals.totalInr === 0) return null;
  if (!it.warnings.some((w) => w.includes("~₹ est."))) return 'no "~₹ est." warning on a priced plan';
  const estimated = it.items.some((i) => i.costEstimated) || it.legs.length > 0;
  return estimated ? null : "no item is marked costEstimated";
}

// ---------- journeys ----------

/** Parse free text like the UI does (city: null), then plan the parsed constraints. */
async function parseThenPlan(text) {
  const parse = await call("POST", "/api/parse", { text, city: null });
  if (parse.status !== 200 || !parse.json?.constraints) return { parse, plan: null };
  const plan = await call("POST", "/api/plan", { constraints: parse.json.constraints }, PLAN_TIMEOUT_MS);
  return { parse, plan };
}

const planChecks = []; // every successful plan, for the totals / label guards

async function planJourney({ id, text, check }) {
  const { parse, plan } = await parseThenPlan(text);
  if (!plan) return record(id, false, `parse failed: ${describeFailure(parse)}`);
  const c = parse.json.constraints;
  if (plan.status !== 200 || !plan.json?.itinerary) {
    return check({ c, plan, it: null, parseSource: parse.json.source });
  }
  const it = plan.json.itinerary;
  planChecks.push({ id, it, partySize: c.partySize });
  return check({ c, plan, it, parseSource: parse.json.source });
}

const src = (c, it) => `parsed city=${c.city}${it ? `, planned ${it.city}` : ""}`;

async function main() {
  const startedAt = new Date();
  const cities = loadCities();
  if (!asJson) console.log(`SmartJourney semifinal smoke → ${baseUrl}\n`);

  // Health
  const health = await call("GET", "/api/health");
  const h = health.json;
  record(
    "health.ok",
    health.status === 200 && h?.ok === true && typeof h.demoMode === "boolean",
    health.status === 200 && h ? `ok=${h.ok} provider=${h.provider ?? "none (rule-based fallback)"} demoMode=${h.demoMode} commit=${h.commit ?? "local"}` : describeFailure(health),
  );

  // Review cases (expected behaviour)
  await planJourney({
    id: "intercity.hyderabad-varanasi.plans-varanasi",
    text: "Hyderabad to Varanasi, 2 days of sightseeing, budget 5000",
    check: ({ c, plan, it }) =>
      it ? record("intercity.hyderabad-varanasi.plans-varanasi", it.city === "varanasi", src(c, it))
        : record("intercity.hyderabad-varanasi.plans-varanasi", false, `${src(c)}; plan ${describeFailure(plan)}`),
  });

  {
    const id = "unsupported.surat-alone.rejected";
    const text = "Plan 2 days of sightseeing in Surat, budget ₹5,000 for one person, with culture and local food.";
    const { parse, plan } = await parseThenPlan(text);
    const unsupported = (r) => r?.status === 400 && r.json?.error?.code === "unsupported_location";
    if (unsupported(parse)) record(id, true, "parse answered unsupported_location");
    else if (!plan) record(id, false, `parse failed: ${describeFailure(parse)}`);
    else if (unsupported(plan)) record(id, true, `plan answered unsupported_location (parsed city=${parse.json.constraints.city})`);
    else if (plan.json?.itinerary) {
      planChecks.push({ id, it: plan.json.itinerary, partySize: parse.json.constraints.partySize });
      record(id, false, `planned ${plan.json.itinerary.city} instead of rejecting Surat`);
    } else record(id, false, `expected unsupported_location, got ${describeFailure(plan)}`);
  }

  await planJourney({
    id: "start-time.5pm.departs-after-17",
    text: "Plan 2 days of sightseeing from Koramangala to Bannerghatta Biological Park, start at 5 pm, budget 5000",
    check: ({ c, plan, it }) => {
      const id = "start-time.5pm.departs-after-17";
      if (!it) return record(id, false, `plan ${describeFailure(plan)}`);
      // Day-one legs after midnight (before 05:00) count as the next calendar day.
      const day1 = it.legs.filter((l) => l.day === 1).map((l) => ({ l, m: toMinutes(l.departAt) + (toMinutes(l.departAt) < 300 ? 1440 : 0) }));
      const early = day1.filter((x) => x.m < 17 * 60);
      if (c.departAt !== "17:00") return record(id, false, `parsed departAt=${c.departAt ?? "null"}, expected 17:00`);
      if (!day1.length) return record(id, false, "no day-1 legs");
      record(id, early.length === 0, early.length ? `day-1 leg ${early[0].l.fromLandmarkId}→${early[0].l.toLandmarkId} departs ${early[0].l.departAt}` : `first day-1 leg departs ${day1[0].l.departAt}`);
    },
  });

  await planJourney({
    id: "sightseeing.bannerghatta-1day.more-than-one-transfer",
    text: "Plan 1 day of sightseeing from Koramangala to Bannerghatta Biological Park, budget 2500",
    check: ({ plan, it }) => {
      const id = "sightseeing.bannerghatta-1day.more-than-one-transfer";
      if (!it) return record(id, false, `plan ${describeFailure(plan)}`);
      const visits = it.items.filter((i) => i.kind === "visit").length;
      record(id, it.legs.length > 1, `${it.legs.length} leg(s), ${visits} visit item(s)`);
    },
  });

  // Currently-passing guards
  for (const [city, text] of [
    ["pune", "Plan 2 days of sightseeing in Pune, budget 6000"],
    ["mysuru", "Plan 2 days in Mysore with heritage and food, budget 5000"],
    ["ooty", "Plan a 2 day trip to Ooty for 2 people, budget 8000"],
  ]) {
    const id = `city.${city}.plans-${city}`;
    await planJourney({
      id,
      text,
      check: ({ c, plan, it }) => {
        if (!it) return record(id, false, `${src(c)}; plan ${describeFailure(plan)}`);
        const ok = it.city === city && it.items.some((i) => i.kind === "visit") && it.legs.length > 0;
        record(id, ok, `${src(c, it)}, ${it.items.length} items, ${it.legs.length} legs, ~₹${it.totals.totalInr} est.`);
      },
    });
  }

  {
    const id = "transport.blr-airport.integer-fares";
    const r = await call("POST", "/api/transport", {
      city: "bengaluru", fromLandmarkId: "blr_airport", toLandmarkId: "mg_road", departAt: "22:00", partySize: 1,
    });
    const opts = r.json?.options;
    if (r.status !== 200 || !Array.isArray(opts)) record(id, false, describeFailure(r));
    else {
      const bad = opts.find((o) => !isInt(o.costMinInr) || !isInt(o.costMaxInr) || !isInt(o.minutes) || o.costMinInr < 0 || o.costMaxInr < o.costMinInr);
      const rec = opts.find((o) => o.id === r.json.recommendedId);
      const ok = opts.length >= 2 && !bad && Boolean(rec) && !rec.excluded;
      record(id, ok, bad ? `option ${bad.id} has non-integer or inverted fares (${bad.costMinInr}–${bad.costMaxInr})`
        : `${opts.length} options, recommended ${r.json.recommendedId}${rec ? ` ~₹${rec.costMinInr}–${rec.costMaxInr} est.` : " (missing)"}, routing=${r.json.routingSource}`);
      const labelled = r.json.estTrafficLabel === "est. traffic" && opts.some((o) => o.costEstimated);
      record("labels.transport.estimates", labelled, labelled ? 'estTrafficLabel "est. traffic" and costEstimated options present' : `estTrafficLabel=${JSON.stringify(r.json.estTrafficLabel)}, costEstimated options=${opts.filter((o) => o.costEstimated).length}`);
    }
  }

  // Totals and labels across every plan produced above
  {
    const problems = planChecks.map((p) => [p.id, totalsProblem(p.it, p.partySize)]).filter(([, e]) => e);
    record("plans.totals-equal-sum-of-items", planChecks.length > 0 && problems.length === 0,
      planChecks.length === 0 ? "no plans were produced" : problems.length ? `${problems[0][0]}: ${problems[0][1]}` : `${planChecks.length} plans checked`);
    const missing = planChecks.map((p) => [p.id, labelProblem(p.it)]).filter(([, e]) => e);
    record("labels.plans.estimates", planChecks.length > 0 && missing.length === 0,
      planChecks.length === 0 ? "no plans were produced" : missing.length ? `${missing[0][0]}: ${missing[0][1]}` : `${planChecks.length} plans carry "~₹ est."`);
  }

  // Landmarks: one ?city=all request, grouped by city (saves 30 requests against prod)
  {
    const id = "landmarks.every-city";
    const r = await call("GET", "/api/landmarks?city=all");
    const list = r.json?.landmarks;
    if (r.status !== 200 || !Array.isArray(list)) record(id, false, describeFailure(r));
    else {
      const counts = new Map(cities.map((c) => [c, 0]));
      for (const l of list) if (counts.has(l.city) && typeof l.lat === "number" && typeof l.lon === "number") counts.set(l.city, counts.get(l.city) + 1);
      const empty = [...counts].filter(([, n]) => n === 0).map(([c]) => c);
      const min = Math.min(...counts.values());
      record(id, empty.length === 0, empty.length ? `no landmarks for ${empty.join(", ")}` : `${cities.length} cities, ${list.length} landmarks (min ${min} per city)`);
    }
  }

  const tally = (s) => results.filter((r) => r.status === s).length;
  const summary = {
    baseUrl, startedAt: startedAt.toISOString(), seconds: Math.round((Date.now() - startedAt) / 1000), requests: requestCount, strict,
    pass: tally("PASS"), fail: tally("FAIL"), knownFail: tally("KNOWN-FAIL"), xpass: tally("XPASS"),
  };
  if (asJson) console.log(JSON.stringify({ summary, results }, null, 2));
  else {
    console.log(`\n${summary.pass} passed, ${summary.fail} failed, ${summary.knownFail} known-failing, ${summary.xpass} known-failing now pass` +
      ` — ${summary.requests} requests in ${summary.seconds}s`);
    if (summary.xpass) console.log("XPASS: remove those ids from KNOWN_FAILING in scripts/semifinal-smoke.mjs.");
  }
  process.exit(summary.fail > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("smoke script crashed:", err?.message ?? err);
  process.exit(1);
});
