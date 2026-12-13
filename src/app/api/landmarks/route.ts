import { NextResponse } from "next/server";
import { City } from "@/lib/schemas";
import { errorResponse } from "@/lib/http/respond";
import { getLandmarks } from "@/lib/seed/load";

export const runtime = "nodejs";
export const maxDuration = 30;

export function GET(req: Request) {
  const param = new URL(req.url).searchParams.get("city") ?? "bengaluru";
  const city = City.safeParse(param);
  if (param !== "all" && !city.success) return errorResponse(400, "invalid_request", "city must be all or one of: " + City.options.join(", "));
  // Landmark IDs are unique across cities, so "all" lets the client name any plan's stops.
  const cities = city.success ? [city.data] : City.options;
  const landmarks = cities.flatMap((c) => getLandmarks(c).map(({ id, name, area, kind, lat, lon, publicPickup }) => ({ id, name, area, kind, lat, lon, publicPickup, city: c })));
  return NextResponse.json({ landmarks }, { headers: { "Cache-Control": "public, max-age=3600" } });
}
