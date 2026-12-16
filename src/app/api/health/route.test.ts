import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { HealthResponse, City } from "@/lib/schemas";
import { AI_KEY_ENVS } from "@/lib/ai/providers";

vi.mock("server-only", () => ({}));

const seedFailure = vi.hoisted(() => ({ city: null as string | null }));
vi.mock("@/lib/seed/load", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/seed/load")>();
  return {
    ...actual,
    getPlaces: (city: City) => {
      if (city === seedFailure.city) throw new Error("mock seed parse failure");
      return actual.getPlaces(city);
    },
  };
});

const { GET: health } = await import("./route");

const SECRET_NAMES = [...AI_KEY_ENVS, "AI_PROVIDER", "AI_MODEL", "AI_FALLBACK_PROVIDER", "DEMO_MODE", "ORS_API_KEY",
  "AUTH_DATABASE_URL", "AUTH_DATABASE_TOKEN", "TURSO_DATABASE_URL", "TURSO_AUTH_TOKEN"];

beforeEach(() => {
  seedFailure.city = null;
  vi.stubEnv("DEMO_MODE", "false");
  for (const key of AI_KEY_ENVS) vi.stubEnv(key, "");
  vi.stubEnv("AI_PROVIDER", "");
  vi.stubEnv("AI_FALLBACK_PROVIDER", "");
  vi.stubEnv("AUTH_DATABASE_URL", "");
  vi.stubEnv("TURSO_DATABASE_URL", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it("is ready (200, ok true) in fallback mode with every city loaded and no env var names", async () => {
  const res = health();
  expect(res.status).toBe(200);
  expect(res.headers.get("cache-control")).toBe("no-store");
  const text = await res.text();
  const body = JSON.parse(text);
  expect(body).toMatchObject({ ok: true, mode: "fallback", accounts: false, cities: City.options.length, commit: null, demoMode: false, provider: null, fallbackProvider: null, envPresent: {} });
  expect(Object.keys(body).sort()).toEqual(["accounts", "cities", "commit", "demoMode", "envPresent", "fallbackProvider", "mode", "ok", "provider", "time"]);
  expect(HealthResponse.safeParse(body).success).toBe(true);
  for (const name of SECRET_NAMES) expect(text).not.toContain(name);
  expect(text).not.toMatch(/[A-Z][A-Z0-9]*_[A-Z0-9_]+/);
});

it("never echoes key values or model ids when a key is configured", async () => {
  vi.stubEnv("AI_PROVIDER", "groq");
  vi.stubEnv("GROQ_API_KEY", "sk-test-secret-value");
  vi.stubEnv("AI_FALLBACK_PROVIDER", "openrouter");
  vi.stubEnv("OPENROUTER_API_KEY", "or-test-secret-value");
  vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "abcdef1234567890");
  const res = health();
  const text = await res.text();
  expect(JSON.parse(text)).toMatchObject({ ok: true, mode: "ai", provider: "groq", fallbackProvider: null, commit: "abcdef1", envPresent: {} });
  expect(text).not.toContain("secret-value");
  expect(text).not.toContain("llama");
  expect(text).not.toContain("openrouter");
  for (const name of SECRET_NAMES) expect(text).not.toContain(name);
});

it("returns 503 with ok false when a city's seed fails to load, without leaking the error", async () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  seedFailure.city = "delhi";
  const res = health();
  expect(res.status).toBe(503);
  const text = await res.text();
  expect(JSON.parse(text)).toMatchObject({ ok: false, mode: "fallback", cities: City.options.length - 1 });
  expect(text).not.toContain("mock seed parse failure");
  expect(errors).toHaveBeenCalledTimes(1);
  expect(String(errors.mock.calls[0][0])).toContain("delhi");
});
