import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { healthMode, primaryProvider } from "@/app/api/health/diagnostics";
import { AI_KEY_ENVS, demoMode, providerChain } from "./providers";

vi.mock("server-only", () => ({}));

beforeEach(() => {
  vi.stubEnv("DEMO_MODE", "false");
  for (const key of AI_KEY_ENVS) vi.stubEnv(key, "");
  vi.stubEnv("AI_PROVIDER", "");
  vi.stubEnv("AI_FALLBACK_PROVIDER", "");
});

afterEach(() => vi.unstubAllEnvs());

it("no keys -> fallback", () => {
  expect(providerChain()).toHaveLength(0);
  expect(healthMode()).toBe("fallback");
  expect(primaryProvider("fallback")).toBeNull();
});

it("DEMO_MODE=true -> demo, even with a key present", () => {
  vi.stubEnv("DEMO_MODE", "true");
  vi.stubEnv("GROQ_API_KEY", "test-only");
  expect(demoMode()).toBe(true);
  expect(healthMode()).toBe("demo");
  expect(primaryProvider("demo")).toBeNull();
});

it("DEMO_MODE set to anything but 'true' does not enable demo", () => {
  vi.stubEnv("DEMO_MODE", "1");
  expect(healthMode()).toBe("fallback");
});

it.each(AI_KEY_ENVS)("key %s present -> ai, reporting only the provider family", (key) => {
  vi.stubEnv(key, "test-only");
  expect(healthMode()).toBe("ai");
  const family = primaryProvider("ai");
  expect(family).toMatch(/^(google|groq|openai|openrouter|anthropic)$/);
  expect(providerChain()[0].name.startsWith(`${family}:`)).toBe(true);
});

it("AI_PROVIDER without its key stays in fallback", () => {
  vi.stubEnv("AI_PROVIDER", "openai");
  expect(healthMode()).toBe("fallback");
});
