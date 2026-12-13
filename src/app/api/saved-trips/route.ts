import { NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse, parseBody } from "@/lib/http/respond";
import { rateLimited } from "@/lib/http/ratelimit";
import { Itinerary } from "@/lib/schemas";
import { getAuthenticatedSupabaseUser } from "@/lib/supabase/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SaveTripRequest = z.object({
  title: z.string().trim().min(1).max(100),
  originalQuery: z.string().max(500),
  itinerary: Itinerary,
});

export async function GET() {
  const { supabase, user } = await getAuthenticatedSupabaseUser();
  if (!supabase) return errorResponse(503, "auth_not_configured", "Account storage is not configured yet.");
  if (!user) return errorResponse(401, "unauthorized", "Sign in to view your saved trips.");

  const { data, error } = await supabase
    .from("saved_trips")
    .select("id,title,city,original_query,created_at,itinerary")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return errorResponse(500, "saved_trips_unavailable", "Could not load saved trips.");
  const trips = (data ?? []).flatMap((row) => {
    const parsed = Itinerary.safeParse(row.itinerary);
    return parsed.success ? [{ ...row, itinerary: parsed.data }] : [];
  });
  return NextResponse.json({ trips }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const limited = rateLimited(request, "save-trip");
  if (limited) return limited;

  const body = await parseBody(request, SaveTripRequest, 160 * 1024);
  if (!body.ok) return body.response;

  const { supabase, user } = await getAuthenticatedSupabaseUser();
  if (!supabase) return errorResponse(503, "auth_not_configured", "Account storage is not configured yet.");
  if (!user) return errorResponse(401, "unauthorized", "Sign in to save a trip.");

  const { data, error } = await supabase
    .from("saved_trips")
    .insert({
      user_id: user.id,
      title: body.data.title,
      original_query: body.data.originalQuery,
      city: body.data.itinerary.city,
      itinerary: body.data.itinerary,
    })
    .select("id,title,city,original_query,created_at")
    .single();

  if (error) return errorResponse(500, "save_failed", "Could not save this trip.");
  return NextResponse.json({ trip: data }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
}
