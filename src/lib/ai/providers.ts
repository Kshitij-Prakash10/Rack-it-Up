import "server-only";
import type { LanguageModel } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { createOpenAI } from "@ai-sdk/openai";

export type ProviderName = "google" | "groq" | "openai" | "openrouter" | "anthropic";

const DEFAULT_MODELS: Record<ProviderName, string> = {
  google: "gemini-3.5-flash-lite",
  groq: "llama-3.3-70b-versatile",
  openai: "gpt-4.1-mini",
  openrouter: "meta-llama/llama-3.3-70b-instruct:free",
  anthropic: "claude-opus-5-6",
};

const KEY_ENV: Record<ProviderName, string> = {
  google: "GOOGLE_GENERATIVE_AI_API_KEY",
  groq: "GROQ_API_KEY",
  openai: "OPENAI_API_KEY",
  openrouter: "OPENROUTER_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
};

export interface ResolvedModel {
  name: string; // "google:gemini-3.5-flash-lite"
  model: LanguageModel;
}

function isProvider(v: string | undefined): v is ProviderName {
  return v === "google" || v === "groq" || v === "openai" || v === "openrouter" || v === "anthropic";
}

function build(provider: ProviderName, modelId: string | undefined): ResolvedModel | null {
  const apiKey = process.env[KEY_ENV[provider]];
  if (!apiKey) return null;
  const id = modelId || DEFAULT_MODELS[provider];
  switch (provider) {
    case "google":
      return { name: `google:${id}`, model: createGoogleGenerativeAI({ apiKey })(id) };
    case "groq":
      return { name: `groq:${id}`, model: createGroq({ apiKey })(id) };
    case "openai":
      return { name: `openai:${id}`, model: createOpenAI({ apiKey })(id) };
    case "openrouter":
      return {
        name: `openrouter:${id}`,
        model: createOpenAI({ apiKey, baseURL: "https://openrouter.ai/api/v1" }).chat(id),
      };
    case "anthropic":
      return { name: `anthropic:${id}`, model: createAnthropic({ apiKey })(id) };
  }
}

export function demoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

/**
 * Provider chain from env. If AI_PROVIDER is unset we pick the first provider
 * whose key is present, so setting just one key in Vercel is enough.
 */
export function providerChain(): ResolvedModel[] {
  if (demoMode()) return [];
  const chain: ResolvedModel[] = [];
  const primary = process.env.AI_PROVIDER;
  const fallback = process.env.AI_FALLBACK_PROVIDER;
  if (isProvider(primary)) {
    const m = build(primary, process.env.AI_MODEL);
    if (m) chain.push(m);
  }
  if (isProvider(fallback) && fallback !== primary) {
    const m = build(fallback, process.env.AI_FALLBACK_MODEL);
    if (m) chain.push(m);
  }
  if (chain.length === 0) {
    for (const p of ["google", "groq", "openai", "openrouter", "anthropic"] as const) {
      const m = build(p, undefined);
      if (m) {
        chain.push(m);
        break;
      }
    }
  }
  return chain;
}

export function providerSummary(): { provider: string | null; fallbackProvider: string | null } {
  const chain = providerChain();
  return { provider: chain[0]?.name ?? null, fallbackProvider: chain[1]?.name ?? null };
}

export const AI_KEY_ENVS = Object.values(KEY_ENV);
