import { z } from "zod";

export const ApiError = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
  fallbackUsed: z.boolean(),
});

export const HealthResponse = z.object({
  ok: z.boolean(),
  provider: z.string().nullable(),
  fallbackProvider: z.string().nullable(),
  demoMode: z.boolean(),
  commit: z.string().nullable(),
  envPresent: z.record(z.string(), z.boolean()),
  time: z.string(),
});

export type ApiError = z.infer<typeof ApiError>;
export type HealthResponse = z.infer<typeof HealthResponse>;
