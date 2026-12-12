import { NextResponse } from "next/server";
import { City } from "@/lib/schemas";
import { errorResponse } from "@/lib/http/respond";
import { getLandmarks } from "@/lib/seed/load";

export const runtime = "nodejs";
export const maxDuration = 30;

export function GET(req: Request) {
  const city = City.safeParse(new URL(req.url).searchParams.get("city") ?? "bengaluru");
  if (!city.success) return errorResponse(400, "invalid_request", "city must be one of: " + City.options.join(", "));
  const landmarks = getLandmarks(city.data).map(({ id, name, area, kind, lat, lon, publicPickup }) => ({ id, name, area, kind, lat, lon, publicPickup }));
  return NextResponse.json({ landmarks }, { headers: { "Cache-Control": "public, max-age=3600" } });
}
