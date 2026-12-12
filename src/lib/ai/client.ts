import "server-only";
import { generateText, Output } from "ai";
import type { z } from "zod";
import { providerChain } from "./providers";

/**
 * The ONLY entry point for model calls. Callers always get either a
 * schema-valid result or null — never an exception — and must then use
 * their own deterministic fallback (rule-based parser, template, fixture).
 *
 * Policy (docs/ARCHITECTURE.md §6): timeout per attempt, one retry with the
 * validation error appended, then the next provider in the chain.
 */

const TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS ?? 18000);
const cache = new Map<string, unknown>();
const CACHE_MAX = 200;

function remember(key: string, value: unknown) {
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value as string);
  cache.set(key, value);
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
  /** extra business validation; return an error message to trigger a retry */
  check?: (data: z.infer<S>) => string | null;
  timeoutMs?: number;
}): Promise<StructuredResult<z.infer<S>> | null> {
  const key = `${opts.feature}::${opts.system.length}::${opts.prompt}`;
  if (cache.has(key)) return cache.get(key) as StructuredResult<z.infer<S>>;

  for (const { name, model } of providerChain()) {
    let prompt = opts.prompt;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const { output } = await generateText({
          model,
          system: opts.system,
          prompt,
          output: Output.object({ schema: opts.schema }),
          abortSignal: AbortSignal.timeout(opts.timeoutMs ?? TIMEOUT_MS),
          maxRetries: 0,
          temperature: 0.3,
        });
        const parsed = opts.schema.safeParse(output);
        if (!parsed.success) {
          prompt = `${opts.prompt}\n\nYour previous answer failed validation: ${parsed.error.message.slice(0, 500)}. Return valid JSON only.`;
          continue;
        }
        const problem = opts.check?.(parsed.data) ?? null;
        if (problem) {
          prompt = `${opts.prompt}\n\nYour previous answer was rejected: ${problem}. Fix it.`;
          continue;
        }
        const result = { data: parsed.data, provider: name };
        remember(key, result);
        return result;
      } catch (err) {
        console.warn(`[ai] ${opts.feature} via ${name} failed (attempt ${attempt + 1}):`, (err as Error).message?.slice(0, 200));
        // timeouts / 4xx: go straight to the next provider; 429/5xx get one retry
        const msg = String((err as Error).message ?? "");
        if (!/429|5\d\d|rate|overloaded|validation|schema|parse/i.test(msg)) break;
      }
    }
  }
  return null;
}

/**
 * Short grounded prose (1–2 sentences). `validate` should reject text that
 * mentions numbers not present in the supplied facts.
 */
export async function generateReason(opts: {
  feature: string;
  system: string;
  prompt: string;
  validate?: (text: string) => boolean;
  timeoutMs?: number;
}): Promise<{ text: string; provider: string } | null> {
  const key = `reason::${opts.feature}::${opts.prompt}`;
  if (cache.has(key)) return cache.get(key) as { text: string; provider: string };

  for (const { name, model } of providerChain()) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const { text } = await generateText({
          model,
          system: opts.system,
          prompt: opts.prompt,
          abortSignal: AbortSignal.timeout(opts.timeoutMs ?? Math.min(TIMEOUT_MS, 12000)),
          maxRetries: 0,
          temperature: 0.4,
        });
        const clean = text.trim().replace(/^["']|["']$/g, "");
        if (!clean || clean.length > 400 || (opts.validate && !opts.validate(clean))) continue;
        const result = { text: clean, provider: name };
        remember(key, result);
        return result;
      } catch (err) {
        console.warn(`[ai] reason ${opts.feature} via ${name} failed:`, (err as Error).message?.slice(0, 200));
        break;
      }
    }
  }
  return null;
}

export function aiConfigured(): boolean {
  return providerChain().length > 0;
}
