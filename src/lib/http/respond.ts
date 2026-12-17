import { NextResponse } from "next/server";
import type { z } from "zod";

/** Consistent error shape `{ error: { code, message, details? }, fallbackUsed }`. `details` is optional, non-sensitive context for the UI. */
export function errorResponse(status: number, code: string, message: string, fallbackUsed = false, headers?: HeadersInit, details?: Record<string, unknown>) {
  return NextResponse.json({ error: details ? { code, message, details } : { code, message }, fallbackUsed }, { status, headers });
}

class BodyTooLarge extends Error {}

async function boundedJson(req: Request, maxBytes: number): Promise<unknown> {
  if (Number(req.headers.get("content-length")) > maxBytes) throw new BodyTooLarge();
  const reader = req.body?.getReader();
  if (!reader) throw new SyntaxError("Missing request body");
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      bytes += chunk.value.byteLength;
      if (bytes > maxBytes) {
        void reader.cancel().catch(() => undefined);
        throw new BodyTooLarge();
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

/** Parse a JSON body and optionally bound its byte size before validation. */
export async function parseBody<S extends z.ZodType>(
  req: Request,
  schema: S,
  maxBytes?: number,
): Promise<{ ok: true; data: z.infer<S> } | { ok: false; response: NextResponse }> {
  let json: unknown;
  try {
    json = maxBytes === undefined ? await req.json() : await boundedJson(req, maxBytes);
  } catch (error) {
    if (error instanceof BodyTooLarge) {
      return { ok: false, response: errorResponse(413, "body_too_large", "Request body is too large") };
    }
    return { ok: false, response: errorResponse(400, "bad_json", "Request body must be JSON") };
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return { ok: false, response: errorResponse(400, "invalid_request", parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")) };
  }
  return { ok: true, data: parsed.data };
}
