import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { HealthResponse } from "@/lib/schemas/common";
import { GET } from "./route";

vi.mock("server-only", () => ({}));
const { createClient } = vi.hoisted(() => ({ createClient: vi.fn() }));
vi.mock("@libsql/client", () => ({ createClient }));

beforeEach(() => {
  for (const name of [
    "AI_PROVIDER", "AI_MODEL", "AI_FALLBACK_PROVIDER", "AI_FALLBACK_MODEL", "DEMO_MODE",
    "GOOGLE_GENERATIVE_AI_API_KEY", "GROQ_API_KEY", "OPENAI_API_KEY", "OPENROUTER_API_KEY",
    "AUTH_DATABASE_URL", "AUTH_DATABASE_TOKEN", "TURSO_DATABASE_URL", "TURSO_AUTH_TOKEN",
    "VERCEL_GIT_COMMIT_SHA",
  ]) vi.stubEnv(name, undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("keeps the liveness contract and reports fallback with incomplete configuration", async () => {
  vi.stubEnv("AUTH_DATABASE_URL", "libsql://preview.example.test");
  const response = GET();
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const body = await response.json();
  expect(HealthResponse.safeParse(body).success).toBe(true);
  expect(body).toMatchObject({
    ok: true,
    provider: null,
    demoMode: false,
    accounts: false,
    commit: null,
    capabilities: { ai: "fallback_only", accounts: "disabled" },
  });
});

it("reports configured services without connecting or publishing credential values", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  vi.stubEnv("GROQ_API_KEY", "preview-provider-test-key");
  vi.stubEnv("TURSO_DATABASE_URL", "libsql://preview.example.test");
  vi.stubEnv("TURSO_AUTH_TOKEN", "preview-database-test-token");
  vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "123456789");
  const payload = await GET().text();
  expect(JSON.parse(payload)).toMatchObject({
    provider: "groq:llama-3.3-70b-versatile",
    accounts: true,
    commit: "1234567",
    capabilities: { ai: "configured_unverified", accounts: "configured_unverified" },
    envPresent: { GROQ_API_KEY: true },
  });
  for (const omitted of [
    "preview-provider-test-key", "preview-database-test-token", "preview.example.test",
    "TURSO_DATABASE_URL", "TURSO_AUTH_TOKEN", "ORS_API_KEY", "AI_MODEL",
  ]) expect(payload).not.toContain(omitted);
  expect(fetch).not.toHaveBeenCalled();
  expect(createClient).not.toHaveBeenCalled();
});

it("reports demo mode independently of provider keys", async () => {
  vi.stubEnv("DEMO_MODE", "true");
  vi.stubEnv("GROQ_API_KEY", "preview-provider-test-key");
  expect(await GET().json()).toMatchObject({
    provider: null,
    fallbackProvider: null,
    demoMode: true,
    capabilities: { ai: "demo" },
  });
});
