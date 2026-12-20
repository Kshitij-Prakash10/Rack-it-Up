import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { TransportInputError } from "@/features/transport";
import { PHOTO_SYSTEM, PhotoRead, PhotoRequest, sampleReading, verdictFor } from "@/features/transport/photoFare";
import { generateFromImage } from "@/lib/ai/client";
import { demoMode } from "@/lib/ai/providers";
import { rateLimited } from "@/lib/http/ratelimit";
import { errorResponse, parseBody } from "@/lib/http/respond";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * Snap a meter, app quote or fare chart: the model reads the printed fare,
 * code compares it with our estimate for this trip. The photo is not stored.
 */
export async function POST(req: Request) {
  const limited = rateLimited(req, "transport-fare-photo", 20);
  if (limited) return limited;
  const body = await parseBody(req, PhotoRequest, 2_200_000);
  if (!body.ok) return body.response;
  const { image, mediaType, ...leg } = body.data;
  const base64 = image.replace(/^data:image\/[a-z]+;base64,/, "");
  const digest = createHash("sha256").update(Buffer.from(base64, "base64")).digest("hex");

  const live = await generateFromImage({
    feature: "fare-photo",
    schema: PhotoRead,
    system: PHOTO_SYSTEM,
    prompt: "Read the fare in this photo. Return JSON only.",
    image: { base64, mediaType, digest },
  });
  const sample = live ? null : sampleReading(digest);
  if (!live && !sample) {
    return NextResponse.json(
      { error: { code: "photo_unavailable", message: "Photo reading is unavailable right now. Type the amount into Fare check instead." }, fallbackUsed: true },
      { status: 503 },
    );
  }
  try {
    const result = await verdictFor(live?.data ?? sample!, leg, {
      source: live ? "live" : "sample",
      provider: live?.provider ?? null,
      network: !demoMode(),
    });
    return NextResponse.json({ ...result, fallbackUsed: !live });
  } catch (err) {
    if (err instanceof TransportInputError) return errorResponse(400, err.code, err.message);
    console.error("[api/transport/fare-photo] failed:", (err as Error).message?.slice(0, 200));
    return errorResponse(500, "fare_photo_failed", "Could not check this photo right now.");
  }
}
