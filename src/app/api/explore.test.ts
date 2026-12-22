import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ParseResponse } from "@/lib/schemas";
import { GET as explore } from "./explore/route";
import { GET as health } from "./health/route";
import { POST as parse } from "./parse/route";

vi.mock("server-only", () => ({}));

beforeEach(() => {
  // No LLM keys: the parse route uses the rule-based parser, so nothing calls out.
  vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", "");
  vi.stubEnv("GROQ_API_KEY", "");
  vi.stubEnv("OPENAI_API_KEY", "");
  vi.stubEnv("OPENROUTER_API_KEY", "");
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  vi.stubEnv("RATE_LIMIT_PER_10MIN", "1000");
});

afterEach(() => vi.unstubAllEnvs());

const get = (qs: string) => explore(new Request(`http://localhost/api/explore${qs}`));
const parseText = (text: string) => parse(new Request("http://localhost/api/parse", { method: "POST", body: JSON.stringify({ text }) }));

it("lists all 36 states and union territories with stats", async () => {
  const res = await get("");
  expect(res.status).toBe(200);
  const body = await res.json();
  expect(body.states).toHaveLength(36);
  expect(body.stats).toMatchObject({ states: 28, uts: 8, liveCities: 35 });
  expect(res.headers.get("cache-control")).toContain("max-age");
});

it("returns one state, searches, filters by region and rejects bad input", async () => {
  const kerala = await (await get("?state=kerala")).json();
  expect(kerala.state).toMatchObject({ name: "Kerala", capital: "Thiruvananthapuram" });

  const hits = (await (await get("?q=manali")).json()).hits;
  expect(hits[0]).toMatchObject({ kind: "city", name: "Manali" });

  const ne = await (await get("?region=northeast")).json();
  expect(ne.states).toHaveLength(8);

  expect((await get("?state=atlantis")).status).toBe(404);
  expect((await get("?region=moon")).status).toBe(400);
  expect((await get("?limit=999&q=a")).status).toBe(400);
});

it("refuses uncovered destinations with 422 and structured details", async () => {
  const res = await parseText("3 days in Gangtok, budget 5000");
  expect(res.status).toBe(422);
  const body = await res.json();
  expect(body.error).toMatchObject({
    code: "city_not_covered",
    details: { place: "Gangtok", stateId: "sikkim", stateName: "Sikkim", suggestions: [] },
  });
  expect(body.error.message).toContain("isn't covered");

  const munnar = await (await parseText("Bangalore to Munnar, 2 days")).json();
  expect(munnar.error?.details).toMatchObject({ place: "Munnar", stateId: "kerala" });
  expect(munnar.error.details.suggestions).toEqual(expect.arrayContaining(["kochi", "thiruvananthapuram"]));
});

it("still parses covered trips normally", async () => {
  const res = await parseText("Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000");
  expect(res.status).toBe(200);
  expect(ParseResponse.parse(await res.json()).constraints).toMatchObject({ city: "bengaluru", originLandmarkId: "blr_airport" });
  const jaipur = ParseResponse.parse(await (await parseText("2 days in Jaipur, budget 4000")).json());
  expect(jaipur.constraints.city).toBe("jaipur");
});

it("reports every priced city on /api/health", async () => {
  const body = await health().json();
  expect(body.cities).toBe(35);
});
