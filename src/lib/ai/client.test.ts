import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { z } from "zod";
import { generateReason, generateStructured } from "./client";
import { AI_KEY_ENVS } from "./providers";

vi.mock("server-only", () => ({}));
const fetchMock = vi.fn<typeof fetch>();
const schema = z.object({ answer: z.number() });
const base = { system: "Answer briefly", feature: "test" };

function completion(content: string) {
  return Response.json({
    id: "test", created: 1, model: "mock",
    choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
  });
}

beforeEach(() => {
  vi.stubEnv("DEMO_MODE", "false");
  for (const key of AI_KEY_ENVS) vi.stubEnv(key, "");
  vi.stubEnv("AI_PROVIDER", "groq");
  vi.stubEnv("GROQ_API_KEY", "mock");
  vi.stubEnv("AI_FALLBACK_PROVIDER", "openrouter");
  vi.stubEnv("AI_TIMEOUT_MS", "90000");
  vi.stubGlobal("fetch", fetchMock.mockReset());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("skips both client paths without keys", async () => {
  vi.stubEnv("GROQ_API_KEY", "");
  const opts = { ...base, prompt: "no keys" };
  expect(await generateStructured({ ...opts, schema })).toBeNull();
  expect(await generateReason(opts)).toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
});

it("calls a real provider adapter with mocked fetch, then bypasses its warm cache in demo mode", async () => {
  const opts = { ...base, prompt: "cache" };
  fetchMock.mockResolvedValueOnce(completion('{"answer":3}')).mockResolvedValueOnce(completion("OK"));
  expect(await generateStructured({ ...opts, schema })).toMatchObject({ data: { answer: 3 } });
  expect(await generateReason(opts)).toMatchObject({ text: "OK" });
  vi.stubEnv("DEMO_MODE", "true");
  expect(await generateStructured({ ...opts, schema })).toBeNull();
  expect(await generateReason(opts)).toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it("retries business validation and transient HTTP errors once", async () => {
  fetchMock.mockResolvedValueOnce(completion('{"answer":0}')).mockResolvedValueOnce(completion('{"answer":1}'));
  const result = await generateStructured({
    ...base, prompt: "validation", schema, check: ({ answer }) => answer ? null : "Must be positive",
  });
  expect(result?.data.answer).toBe(1);
  expect(fetchMock.mock.calls[1][1]?.body).toContain("Must be positive");
  fetchMock.mockResolvedValueOnce(new Response("retry", { status: 429 })).mockResolvedValueOnce(completion("ok"));
  expect(await generateReason({ ...base, prompt: "retry" })).toMatchObject({ text: "ok" });
  expect(fetchMock).toHaveBeenCalledTimes(4);
});

it("switches provider after repeated validation failures", async () => {
  vi.stubEnv("OPENROUTER_API_KEY", "mock");
  fetchMock.mockResolvedValueOnce(completion("bad")).mockResolvedValueOnce(completion("bad")).mockResolvedValueOnce(completion("good"));
  const result = await generateReason({ ...base, prompt: "switch", validate: (s) => s === "good" });
  expect(result?.provider).toMatch(/^openrouter:/);
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

it.each([["structured", 18000], ["reason", 12000]] as const)("bounds stalled %s providers by one deadline", async (kind, budget) => {
  vi.useFakeTimers();
  vi.stubEnv("OPENROUTER_API_KEY", "mock");
  fetchMock.mockImplementation(() => new Promise<Response>(() => {}));
  const opts = { ...base, prompt: kind };
  const result = kind === "structured" ? generateStructured({ ...opts, schema }) : generateReason(opts);
  await vi.advanceTimersByTimeAsync(budget);
  expect(await result).toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(2);
  for (const [, init] of fetchMock.mock.calls) expect(init?.signal?.aborted).toBe(true);
});
