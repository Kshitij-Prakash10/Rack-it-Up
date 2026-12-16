// Recapture helper for the semifinal safe set. Not app code; not imported anywhere.
// Usage: node reports/semifinal-pitch/capture.mjs http://localhost:3415 > out.json
// Calls /api/parse then /api/plan for each prompt (sequential, ~1 req/s).
const base = process.argv[2] ?? "http://localhost:3000";
const prompts = JSON.parse(await (await import("node:fs/promises")).readFile(new URL("./prompts.json", import.meta.url), "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function post(path, body) {
  const res = await fetch(base + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, json: await res.json().catch(() => null) };
}
const out = [];
for (const p of prompts) {
  const parse = await post("/api/parse", { text: p.text });
  await sleep(1100);
  const row = { id: p.id, text: p.text, parseStatus: parse.status };
  if (parse.status === 200) {
    const c = parse.json.constraints;
    Object.assign(row, { source: parse.json.source, city: c.city, days: c.days, budgetInr: c.budgetInr, departAt: c.departAt, origin: c.originLandmarkId ?? c.originText, destination: c.destinationLandmarkId ?? c.destinationText, partySize: c.partySize, interests: c.interests });
    const plan = await post("/api/plan", { constraints: c });
    await sleep(1100);
    row.planStatus = plan.status;
    if (plan.status === 200) {
      const it = plan.json.itinerary;
      Object.assign(row, { planSource: plan.json.source, planDays: it.days, totalInr: it.totals.totalInr, activitiesInr: it.totals.activitiesInr, transportInr: it.totals.transportInr, withinBudget: it.withinBudget, legs: it.legs.length, firstLeg: it.legs[0] ? `${it.legs[0].fromLandmarkId} -> ${it.legs[0].toLandmarkId} ${it.legs[0].departAt} ${it.legs[0].chosenLabel} ₹${it.legs[0].costInr}` : null, co2g: it.totals.co2g, co2AllCabG: it.totals.co2AllCabG, warnings: it.warnings });
    } else row.planError = plan.json;
  } else row.parseError = parse.json;
  out.push(row);
}
console.log(JSON.stringify(out, null, 2));
