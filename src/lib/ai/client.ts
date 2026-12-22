import "server-only";
import type { AnthropicLanguageModelOptions } from "@ai-sdk/anthropic";
import { APICallError, generateText, jsonSchema, Output, type JSONSchema7 } from "ai";
import { z } from "zod";
import { demoMode, providerChain, type ResolvedModel } from "./providers";

const cache = new Map<string, unknown>();
const coolingUntil = new Map<string, number>();
const CACHE_MAX = 200;
// Leave room for routing (up to 6s) and deterministic fallbacks on 30s routes.
const STRUCTURED_BUDGET_MS = 18_000;
const REASON_BUDGET_MS = 12_000;
const COOLDOWN_MS = 60_000;
const GROQ_STRICT_MODEL = "groq:moonshotai/kimi-k2-instruct-0905";
const CLAUDE_OPUS = "anthropic:claude-opus-5-6";

/**
 * Claude Opus 5.6 rejects temperature and always thinks, so effort is its only control:
 * low, to fit the deadlines above. Thinking counts toward maxOutputTokens. `fallbacks`
 * lets the API answer with another Claude model if a safety classifier declines.
 */
function modelSettings(name: string, temperature: number) {
  if (name !== CLAUDE_OPUS) return { temperature };
  return {
    maxOutputTokens: 16_000,
    providerOptions: { anthropic: { effort: "low", fallbacks: "default" } satisfies AnthropicLanguageModelOptions },
  };
}

function recordFailure(provider: string) {
  const configured = Number(process.env.AI_COOLDOWN_MS ?? COOLDOWN_MS);
  const duration = Number.isFinite(configured) && configured >= 0 ? configured : COOLDOWN_MS;
  const until = Date.now() + duration;
  coolingUntil.set(provider, until);
  return until;
}

function providerSchema(schema: z.ZodType): JSONSchema7 {
  return z.toJSONSchema(schema, {
    target: "draft-07",
    override: ({ jsonSchema: field, path }) => {
      delete field.pattern;
      if (field.type !== "integer") return;
      const name = path.at(-1);
      if (typeof field.minimum === "number" && field.minimum <= Number.MIN_SAFE_INTEGER) {
        field.minimum = name === "day" ? 1 : name === "order" ? 0 : -1_000_000;
      }
      if (typeof field.maximum === "number" && field.maximum >= Number.MAX_SAFE_INTEGER) {
        field.maximum = name === "day" ? 7 : name === "order" ? 20 : 1_000_000;
      }
    },
  }) as JSONSchema7;
}

function retryable(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if ("statusCode" in error && typeof error.statusCode === "number") {
    return error.statusCode === 429 || (error.statusCode >= 500 && error.statusCode < 600);
  }
  return /429|5\d\d|rate limit|overloaded|validation|schema|parse|NoObjectGenerated/i.test(error.name + " " + error.message);
}

type Attempt<T> = (provider: ResolvedModel, signal: AbortSignal) => Promise<T | null>;

/** Null from an attempt means validation failed. Share one deadline across
 * retries and providers, reserving time for the fallback when configured. */
async function runWithFallback<T>(key: string, budgetMs: number, timeoutMs: number | undefined, run: Attempt<T>): Promise<T | null> {
  if (demoMode()) return null;
  if (cache.has(key)) return cache.get(key) as T;

  const deadline = performance.now() + budgetMs;
  const configured = timeoutMs ?? Number(process.env.AI_TIMEOUT_MS);
  const attemptLimit = Number.isFinite(configured) && configured > 0 ? configured : budgetMs;
  const providers = providerChain().filter(({ name }) => (coolingUntil.get(name) ?? 0) <= Date.now());
  for (const [index, provider] of providers.entries()) {
    const now = performance.now();
    const providerDeadline = now + (deadline - now) / (providers.length - index);
    let lastFailure: number | undefined;
    for (let attempt = 0; attempt < 2; attempt++) {
      const remaining = providerDeadline - performance.now();
      if (remaining <= 0) break;
      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      // Race the abort as well, so a provider ignoring cancellation cannot
      // hold the caller past the deadline.
      const timeout = new Promise<null>((resolve) => {
        timer = setTimeout(() => {
          lastFailure = recordFailure(provider.name);
          controller.abort();
          resolve(null);
        }, Math.min(attemptLimit, remaining));
      });
      try {
        const result = await Promise.race([run(provider, controller.signal), timeout]);
        if (controller.signal.aborted) break;
        if (result === null) continue;
        if (lastFailure !== undefined && coolingUntil.get(provider.name) === lastFailure) coolingUntil.delete(provider.name);
        if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value as string);
        cache.set(key, result);
        return result;
      } catch (error) {
        if (APICallError.isInstance(error) && error.statusCode !== undefined && error.statusCode >= 400 && error.statusCode < 600) {
          lastFailure = recordFailure(provider.name);
        }
        if (controller.signal.aborted || !retryable(error)) break;
      } finally {
        clearTimeout(timer);
      }
    }
  }
  return null;
}

export interface StructuredResult<T> {
  data: T;
  provider: string;
}

export async function generateStructured<S extends z.ZodType>(opts: {
  feature: string;
  schema: S;
  system: string;
  prompt: string;
  check?: (data: z.infer<S>) => string | null;
  timeoutMs?: number;
}): Promise<StructuredResult<z.infer<S>> | null> {
  const key = JSON.stringify(["structured", opts.feature, opts.system, opts.prompt]);
  let prompt = opts.prompt;
  return runWithFallback(key, STRUCTURED_BUDGET_MS, opts.timeoutMs, async ({ name, model }, signal) => {
    const schema = providerSchema(opts.schema);
    const groqJsonMode = name.startsWith("groq:") && name !== GROQ_STRICT_MODEL;
    const { output } = await generateText({
      model,
      system: groqJsonMode ? `${opts.system}\nReturn a JSON object matching this schema: ${JSON.stringify(schema)}` : opts.system,
      prompt,
      output: groqJsonMode ? Output.json() : Output.object({ schema: jsonSchema(schema) }),
      abortSignal: signal,
      maxRetries: 0,
      ...modelSettings(name, 0.3),
      ...(groqJsonMode && { providerOptions: { groq: { structuredOutputs: false } } }),
    });
    const parsed = opts.schema.safeParse(output);
    if (!parsed.success) {
      prompt = `${opts.prompt}\n\nYour previous answer failed validation: ${parsed.error.message.slice(0, 500)}. Return valid JSON only.`;
      return null;
    }
    const problem = opts.check?.(parsed.data);
    if (problem) {
      prompt = `${opts.prompt}\n\nYour previous answer was rejected: ${problem}. Fix it.`;
      return null;
    }
    return { data: parsed.data, provider: name };
  });
}

/**
 * Read an image into a schema. Only providers that accept images are tried
 * (Google, OpenAI, Anthropic). The model reads what is printed; it never computes.
 */
export async function generateFromImage<S extends z.ZodType>(opts: {
  feature: string;
  schema: S;
  system: string;
  prompt: string;
  image: { base64: string; mediaType: "image/jpeg" | "image/png" | "image/webp"; digest: string };
  timeoutMs?: number;
}): Promise<StructuredResult<z.infer<S>> | null> {
  const key = JSON.stringify(["image", opts.feature, opts.system, opts.prompt, opts.image.digest]);
  return runWithFallback(key, STRUCTURED_BUDGET_MS, opts.timeoutMs, async ({ name, model }, signal) => {
    if (!visionCapable(name)) return null;
    const { output } = await generateText({
      model,
      system: opts.system,
      messages: [{
        role: "user",
        content: [
          { type: "text", text: opts.prompt },
          { type: "image", image: opts.image.base64, mediaType: opts.image.mediaType },
        ],
      }],
      output: Output.object({ schema: jsonSchema(providerSchema(opts.schema)) }),
      abortSignal: signal,
      maxRetries: 0,
      ...modelSettings(name, 0),
    });
    const parsed = opts.schema.safeParse(output);
    return parsed.success ? { data: parsed.data, provider: name } : null;
  });
}

/** Providers whose default models accept images. */
function visionCapable(name: string): boolean {
  return name.startsWith("google:") || name.startsWith("openai:") || name.startsWith("anthropic:");
}

/** True when at least one configured provider can read images. */
export function visionConfigured(): boolean {
  return providerChain().some(({ name }) => visionCapable(name));
}

export async function generateReason(opts: {
  feature: string;
  system: string;
  prompt: string;
  validate?: (text: string) => boolean;
  timeoutMs?: number;
}): Promise<{ text: string; provider: string } | null> {
  const key = JSON.stringify(["reason", opts.feature, opts.system, opts.prompt]);
  return runWithFallback(key, REASON_BUDGET_MS, opts.timeoutMs, async ({ name, model }, signal) => {
    const { text, finishReason } = await generateText({
      model,
      system: opts.system,
      prompt: opts.prompt,
      abortSignal: signal,
      maxRetries: 0,
      ...modelSettings(name, 0.4),
    });
    // A declined answer can carry partial text; move on to the next provider.
    if (finishReason === "content-filter") throw new Error("Stopped by the provider's content filter");
    const clean = text.trim().replace(/^["']|["']$/g, "");
    if (!clean || clean.length > 400 || (opts.validate && !opts.validate(clean))) return null;
    return { text: clean, provider: name };
  });
}

export function aiConfigured(): boolean {
  return providerChain().length > 0;
}
