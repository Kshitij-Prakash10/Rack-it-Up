import { afterEach, beforeEach, expect, it, vi } from "vitest";
import fixtures from "../../../data/fixtures/parse.json";
import { PlanResponse, RebudgetResponse } from "@/lib/schemas";
import { GET as health } from "./health/route";
import { POST as parse } from "./parse/route";
import { POST as plan } from "./plan/route";
import { POST as rebudget } from "./plan/rebudget/route";

vi.mock("server-only", () => ({}));

beforeEach(() => {
  vi.stubEnv("DEMO_MODE", "true");
  vi.stubEnv("RATE_LIMIT_PER_10MIN", "8");
  vi.stubEnv("VERCEL", "1");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

function post(handler: (req: Request) => Promise<Response>, body: unknown, ip: string) {
  return handler(new Request("http://localhost", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
    body: JSON.stringify(body),
  }));
}

async function heroItinerary(ip: string) {
  const response = await post(plan, { constraints: fixtures[2].constraints }, ip);
  expect(response.status).toBe(200);
  return PlanResponse.parse(await response.json()).itinerary;
}

it.each([
  { city: "bengaluru", originText: null, destinationText: "Surat" },
  { city: "bengaluru", originText: "Yelahanka railway station" },
])("rejects unsupported locations without substituting another route", async (location) => {
  const constraints = { ...fixtures[2].constraints, ...location, originLandmarkId: null };
  const response = await post(plan, { constraints }, "192.0.2.40");
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ error: { code: "unsupported_location" } });
});

it("refuses an unsupported destination named only in the message", async () => {
  const ip = "192.0.2.41";
  const parsed = await post(parse, { text: "Plan 2 days of sightseeing in Surat, budget ₹5,000 for one person, with culture and local food." }, ip);
  expect(parsed.status).toBe(200);
  const { constraints } = await parsed.json();
  expect(constraints).toMatchObject({ destinationText: "Surat", budgetInr: 5000 });
  const response = await post(plan, { constraints }, ip);
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ error: { code: "unsupported_location", message: expect.stringMatching(/can't plan Surat yet/) } });
});

it("validates rebudget limits in the standard error shape", async () => {
  const ip = "192.0.2.1";
  const itinerary = await heroItinerary(ip);
  const leg = itinerary.legs[0];
  const cases = [
    { itinerary: { ...itinerary, legs: Array.from({ length: 61 }, () => leg) }, newBudgetInr: 3000 },
    { itinerary: { ...itinerary, legs: [{ ...leg, costInr: -1 }] }, newBudgetInr: 3000 },
    { itinerary: { ...itinerary, legs: [{ ...leg, toLandmarkId: "unknown-landmark" }] }, newBudgetInr: 3000 },
    { itinerary, newBudgetInr: 1_000_001 },
  ];
  for (const body of cases) {
    const response = await post(rebudget, body, ip);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: "invalid_request" }, fallbackUsed: false });
  }
});

it("recomputes transport cost and cab emissions before rebudgeting", async () => {
  const ip = "192.0.2.2";
  const itinerary = await heroItinerary(ip);
  const newBudgetInr = itinerary.budgetInr;
  const baseline = await post(rebudget, { itinerary, newBudgetInr }, ip);
  const edited = {
    ...itinerary,
    legs: itinerary.legs.map((leg) => ({ ...leg, costInr: 0, co2g: 0 })),
    totals: { ...itinerary.totals, co2AllCabG: 1 },
  };
  const checked = await post(rebudget, { itinerary: edited, newBudgetInr }, ip);
  expect(checked.status).toBe(200);
  const result = RebudgetResponse.parse(await checked.json());
  expect(result).toEqual(RebudgetResponse.parse(await baseline.json()));
  expect(result.itinerary.totals.co2AllCabG).toBeGreaterThan(1);
});

it("returns Retry-After for the ninth request and leaves the window unchanged", async () => {
  vi.useFakeTimers();
  const ip = "192.0.2.3";
  const itinerary = await heroItinerary(ip);
  const body = { itinerary, newBudgetInr: 3000 };
  for (let count = 0; count < 8; count++) {
    expect((await post(rebudget, body, ip)).status).toBe(200);
  }
  const limited = await post(rebudget, body, ip);
  expect(limited.status).toBe(429);
  expect(limited.headers.get("retry-after")).toBe("600");
  await vi.advanceTimersByTimeAsync(599_000);
  expect((await post(rebudget, body, ip)).headers.get("retry-after")).toBe("1");
  await vi.advanceTimersByTimeAsync(1000);
  expect((await post(rebudget, body, ip)).status).toBe(200);
});

it("reads parse text up to the 500-character limit, crops the rest and rejects oversized prompt bodies without a Content-Length header", async () => {
  const ip = "192.0.2.4";
  const within = "Explore Bengaluru for 4 days".padEnd(320, ".") + " budget 9999";
  const kept = await post(parse, { text: within }, ip);
  expect(kept.status).toBe(200);
  expect(await kept.json()).toMatchObject({ source: "fallback", constraints: { days: 4, budgetInr: 9999 } });
  const text = "Explore Bengaluru for 4 days".padEnd(500, ".") + " budget 9999";
  const cropped = await post(parse, { text }, ip);
  expect(cropped.status).toBe(200);
  expect(await cropped.json()).toMatchObject({ source: "fallback", constraints: { days: 4, budgetInr: null } });
  const oversized = { text: "₹".repeat(22_000) };
  for (const handler of [parse, plan]) {
    const response = await post(handler, oversized, ip);
    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ error: { code: "body_too_large" } });
  }
});

it("reports disabled demo mode accurately and preserves key-presence flags", async () => {
  vi.stubEnv("DEMO_MODE", "false");
  vi.stubEnv("GROQ_API_KEY", "");
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  const body = await health().json();
  expect(body).toMatchObject({ demoMode: false, mode: "fallback" });
  expect(body.envPresent).toEqual({});
});

it("does not reprice legs when the party size cannot be inferred", async () => {
  const ip = "192.0.2.9";
  const response0 = await post(plan, { constraints: { ...fixtures[2].constraints, partySize: 3 } }, ip);
  expect(response0.status).toBe(200);
  const itinerary = PlanResponse.parse(await response0.json()).itinerary;
  expect(itinerary.totals.transportInr).toBeGreaterThan(0);
  const ambiguous = { ...itinerary, items: itinerary.items.map((item) => ({ ...item, estCostInr: 0 })) };
  const response = await post(rebudget, { itinerary: ambiguous, newBudgetInr: (itinerary.budgetInr ?? 3000) - 500 }, ip);
  expect(response.status).toBe(200);
  const result = RebudgetResponse.parse(await response.json());
  expect(result.diff).toEqual([]);
  expect(result.itinerary.legs.map((leg) => leg.costInr)).toEqual(itinerary.legs.map((leg) => leg.costInr));
  expect(result.itinerary.totals.transportInr).toBe(itinerary.totals.transportInr);
  expect(result.itinerary.warnings).toContain("Can't re-plan this itinerary safely");
});
