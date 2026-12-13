import { afterEach, expect, it, vi } from "vitest";
import { HealthResponse, MatchResponse, ParseResponse, PlanResponse, RebudgetResponse, TransportResponse } from "@/lib/schemas";
import fixtures from "../../../data/fixtures/parse.json";
import { GET as health } from "./health/route";
import { POST as parse } from "./parse/route";
import { POST as plan } from "./plan/route";
import { POST as rebudget } from "./plan/rebudget/route";
import { POST as transport } from "./transport/route";
import { POST as match } from "./match/route";
import { AI_KEY_ENVS } from "@/lib/ai/providers";

vi.mock("server-only", () => ({}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function post(handler: (req: Request) => Promise<Response>, body: unknown, path = "/") {
  const result = await handler(new Request(new URL(path, "http://localhost"), { method: "POST", body: JSON.stringify(body) }));
  expect(result.status).toBe(200);
  return result.json();
}

it("replays all demo intents offline, recomputes edited plans and skips AI, routing and weather", async () => {
  vi.stubEnv("DEMO_MODE", "true");
  vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", "test-only");
  const fetchMock = vi.fn().mockRejectedValue(new Error("Unexpected network"));
  vi.stubGlobal("fetch", fetchMock);
  expect(HealthResponse.parse(await health().json())).toMatchObject({ demoMode: true, provider: null });
  expect(fixtures).toHaveLength(3);
  for (const { text, constraints } of fixtures) {
    const parsed = ParseResponse.parse(await post(parse, { text: text.toUpperCase().replaceAll(" ", "  ") }));
    expect(parsed).toEqual({ constraints, source: "fixture", provider: null });
    const edited = { ...parsed.constraints, budgetInr: 4321, days: 3 };
    const result = PlanResponse.parse(await post(plan, { constraints: edited }));
    expect(result.source).toBe("fallback");
    expect(result.itinerary).toMatchObject({ budgetInr: 4321, days: 3 });
    const adjusted = RebudgetResponse.parse(await post(rebudget, { itinerary: result.itinerary, newBudgetInr: 2700 }));
    expect(adjusted.itinerary.budgetInr).toBe(2700);
  }
  const unmatched = await post(parse, { text: "Explore Bengaluru for 4 days" });
  expect(unmatched).toMatchObject({ source: "fallback", constraints: { days: 4 } });
  expect(await post(parse, { text: fixtures[1].text, city: "delhi" })).toMatchObject({ source: "fallback" });

  const leg = { city: "bengaluru", fromLandmarkId: "blr_airport", toLandmarkId: "indiranagar", departAt: "22:00" };
  const travel = TransportResponse.parse(await post(transport, leg));
  expect(travel).toMatchObject({ reasonSource: "template", weather: { source: "none" } });
  const user = { ageBand: "18-21", gender: "woman", sameGenderOnly: true, interests: [], dailyBudgetInr: 1500, style: null };
  const matches = MatchResponse.parse(await post(match, { ...leg, user }));
  expect(matches.companions.length).toBeGreaterThan(0);
  expect(matches.companions.every((c) => c.whySource === "template")).toBe(true);
  expect(fetchMock).not.toHaveBeenCalled();
});

it("keeps Plan comparisons on the planner's distance when live Move routing is enabled", async () => {
  vi.stubEnv("DEMO_MODE", "false");
  for (const key of AI_KEY_ENVS) vi.stubEnv(key, "");
  const fetchMock = vi.fn().mockResolvedValue(
    Response.json({ code: "Ok", routes: [{ distance: 42_000, duration: 3_000 }] }),
  );
  vi.stubGlobal("fetch", fetchMock);
  const constraints = fixtures[2].constraints;
  const planned = PlanResponse.parse(await post(plan, { constraints }));
  const first = planned.itinerary.legs[0];
  const leg = { city: "bengaluru", fromLandmarkId: first.fromLandmarkId, toLandmarkId: first.toLandmarkId,
    departAt: first.departAt, preference: constraints.preference, safety: constraints.safety, rainCheck: false };
  const live = TransportResponse.parse(await post(transport, leg));
  expect(live.routingSource).toBe("osrm");
  const linked = TransportResponse.parse(await post(transport, leg, "/api/transport?routing=plan"));
  const chosen = linked.options.find((option) => option.id === first.chosenOptionId);
  expect(chosen).toMatchObject({ costMinInr: first.costInr, minutes: first.minutes });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
