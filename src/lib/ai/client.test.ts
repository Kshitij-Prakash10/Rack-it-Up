import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { z } from "zod";
import { generateFromImage, generateReason, generateStructured } from "./client";
import { AI_KEY_ENVS, providerChain } from "./providers";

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
  vi.stubEnv("AI_MODEL", `mock-hang-${kind}`);
  vi.stubEnv("AI_FALLBACK_MODEL", `mock-hang-${kind}`);
  vi.stubEnv("OPENROUTER_API_KEY", "mock");
  fetchMock.mockImplementation(() => new Promise<Response>(() => {}));
  const opts = { ...base, prompt: kind };
  const result = kind === "structured" ? generateStructured({ ...opts, schema }) : generateReason(opts);
  await vi.advanceTimersByTimeAsync(budget);
  expect(await result).toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(2);
  for (const [, init] of fetchMock.mock.calls) expect(init?.signal?.aborted).toBe(true);
  const next = { ...opts, prompt: `next ${kind}` };
  const started = performance.now();
  expect(await generateStructured({ ...next, schema })).toBeNull();
  expect(performance.now() - started).toBeLessThan(100);
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it("keeps a provider with a client error cooling until the configured interval expires", async () => {
  vi.useFakeTimers();
  vi.stubEnv("AI_MODEL", "mock-4xx");
  vi.stubEnv("AI_COOLDOWN_MS", "250");
  fetchMock.mockResolvedValueOnce(new Response("invalid request", { status: 400 })).mockResolvedValueOnce(completion("ready"));
  expect(await generateReason({ ...base, prompt: "first error" })).toBeNull();
  expect(await generateReason({ ...base, prompt: "still cooling" })).toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(250);
  expect(await generateReason({ ...base, prompt: "after cool-down" })).toMatchObject({ text: "ready" });
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it.each([
  ["google", "GOOGLE_GENERATIVE_AI_API_KEY"],
  ["groq", "GROQ_API_KEY"],
  ["openai", "OPENAI_API_KEY"],
] as const)("sends a compatible structured request to %s", async (provider, key) => {
  vi.stubEnv("AI_PROVIDER", provider);
  vi.stubEnv(key, "mock");
  fetchMock.mockResolvedValue(new Response(null, { status: 400 }));
  const schema = z.object({ items: z.array(z.object({
    day: z.number().int(),
    order: z.number().int(),
    at: z.string().regex(/^\d\d:\d\d$/),
  })) });
  await generateStructured({ ...base, prompt: `shape for ${provider}`, schema });
  const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
  const fields = provider === "google" ? body.generationConfig.responseJsonSchema.properties.items.items.properties
    : provider === "openai" ? body.text.format.schema.properties.items.items.properties
    : JSON.parse(body.messages[0].content.split("matching this schema: ")[1]).properties.items.items.properties;
  if (provider === "groq") expect(body.response_format).toEqual({ type: "json_object" });
  expect(fields.day).toMatchObject({ minimum: 1, maximum: 7 });
  expect(fields.order).toMatchObject({ minimum: 0, maximum: 20 });
  expect(fields.at).not.toHaveProperty("pattern");
});

function claude(stop_reason: string, text: string) {
  return Response.json({
    id: "test", type: "message", role: "assistant", model: "claude-opus-5-6",
    content: [{ type: "text", text }], stop_reason, stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 },
  });
}

function useClaude() {
  vi.stubEnv("AI_PROVIDER", "anthropic");
  vi.stubEnv("ANTHROPIC_API_KEY", "mock");
  vi.stubEnv("ANTHROPIC_BASE_URL", "https://api.anthropic.com/v1");
  vi.stubEnv("AI_COOLDOWN_MS", "0");
}

const sentBody = (call = 0) => JSON.parse(String(fetchMock.mock.calls[call][1]?.body));

it("sends Claude Opus 5.6 low effort and native structured output, without temperature or a forced tool", async () => {
  useClaude();
  fetchMock.mockResolvedValueOnce(claude("end_turn", '{"day":2}'));
  const result = await generateStructured({ ...base, prompt: "claude shape", schema: z.object({ day: z.number().int().min(1).max(7) }) });
  expect(result).toEqual({ data: { day: 2 }, provider: "anthropic:claude-opus-5-6" });
  const body = sentBody();
  expect(body).toMatchObject({
    model: "claude-opus-5-6", max_tokens: 16000, fallbacks: "default", thinking: { type: "adaptive" },
    output_config: { effort: "low", format: { type: "json_schema" } },
  });
  for (const key of ["temperature", "tools", "tool_choice"]) expect(body).not.toHaveProperty(key);
  // The API rejects numeric bounds, so the SDK must not send them as schema keywords.
  expect(body.output_config.format.schema.properties.day).not.toHaveProperty("minimum");
});

it("reads images with Claude", async () => {
  useClaude();
  fetchMock.mockResolvedValueOnce(claude("end_turn", '{"answer":186}'));
  const image = { base64: "aGk=", mediaType: "image/jpeg", digest: "claude-image" } as const;
  expect(await generateFromImage({ ...base, prompt: "read", schema, image })).toMatchObject({ data: { answer: 186 } });
  expect(sentBody().messages[0].content[1]).toMatchObject({ type: "image", source: { type: "base64", media_type: "image/jpeg" } });
});

it("drops a declined Claude answer and one that missed the schema, then uses the fallback provider", async () => {
  useClaude();
  vi.stubEnv("OPENROUTER_API_KEY", "mock");
  fetchMock.mockResolvedValueOnce(claude("refusal", "Partial")).mockResolvedValueOnce(completion("Full answer"));
  expect(await generateReason({ ...base, prompt: "refusal" })).toMatchObject({ text: "Full answer", provider: expect.stringMatching(/^openrouter:/) });
  expect(fetchMock).toHaveBeenCalledTimes(2);
  fetchMock.mockReset().mockImplementation(async (url) =>
    String(url).includes("anthropic") ? claude("schema_enforcement_failed", '{"answer":1}') : completion('{"answer":3}'));
  expect(await generateStructured({ ...base, prompt: "schema failed", schema })).toMatchObject({ data: { answer: 3 } });
});

it("keeps the existing provider when an Anthropic key is added without AI_PROVIDER", () => {
  vi.stubEnv("AI_PROVIDER", "");
  vi.stubEnv("AI_FALLBACK_PROVIDER", "");
  vi.stubEnv("GROQ_API_KEY", "");
  vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", "mock");
  vi.stubEnv("ANTHROPIC_API_KEY", "mock");
  expect(providerChain().map((p) => p.name.split(":")[0])).toEqual(["google"]);
});
