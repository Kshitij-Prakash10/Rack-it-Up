import { errorResponse } from "./respond";

/** Best-effort per-IP limiter (in-memory, per serverless instance). */
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_KEYS = 5000;

export function rateLimited(req: Pick<Request, "headers">, bucket: string, max = Infinity) {
  const configured = Number(process.env.RATE_LIMIT_PER_10MIN ?? 60);
  const limit = Math.min(max, Number.isFinite(configured) ? Math.max(0, Math.floor(configured)) : 60);
  // Trust the forwarded address only behind the Vercel proxy.
  const ip = (process.env.VERCEL === "1" && req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()) || "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const active = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (active.length >= limit) {
    const oldestRequired = active[active.length - limit] ?? now;
    const retryAfter = Math.ceil((oldestRequired + WINDOW_MS - now) / 1000);
    return errorResponse(429, "rate_limited", "Too many requests — try again in a few minutes.", false, {
      "Retry-After": String(retryAfter),
    });
  }
  active.push(now);
  hits.delete(key);
  hits.set(key, active);
  const oldest = hits.keys().next().value;
  if (hits.size > MAX_KEYS && oldest !== undefined) hits.delete(oldest);
  return null;
}
