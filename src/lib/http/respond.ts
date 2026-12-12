import { NextResponse } from "next/server";
import type { z } from "zod";

export function errorResponse(status: number, code: string, message: string, fallbackUsed = false) {
  return NextResponse.json({ error: { code, message }, fallbackUsed }, { status });
}

/** Parse a JSON body with a Zod schema; returns data or a 400 response. */
export async function parseBody<S extends z.ZodType>(
  req: Request,
  schema: S,
): Promise<{ ok: true; data: z.infer<S> } | { ok: false; response: NextResponse }> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return { ok: false, response: errorResponse(400, "bad_json", "Request body must be JSON") };
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return { ok: false, response: errorResponse(400, "invalid_request", parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")) };
  }
  return { ok: true, data: parsed.data };
}
