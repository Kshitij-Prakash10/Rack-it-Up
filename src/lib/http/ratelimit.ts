/** Best-effort per-IP limiter (in-memory, per serverless instance). */
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;

export function rateLimited(req: Request, bucket: string): boolean {
  const limit = Number(process.env.RATE_LIMIT_PER_10MIN ?? 60);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > limit;
}
