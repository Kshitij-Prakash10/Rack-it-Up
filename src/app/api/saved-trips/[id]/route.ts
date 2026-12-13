import { z } from "zod";
import { errorResponse } from "@/lib/http/respond";
import { getAuthenticatedSupabaseUser } from "@/lib/supabase/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Uuid = z.string().uuid();

export async function DELETE(_request: Request, context: RouteContext<"/api/saved-trips/[id]">) {
  const { id } = await context.params;
  if (!Uuid.safeParse(id).success) return errorResponse(400, "invalid_id", "Saved trip ID is invalid.");

  const { supabase, user } = await getAuthenticatedSupabaseUser();
  if (!supabase) return errorResponse(503, "auth_not_configured", "Account storage is not configured yet.");
  if (!user) return errorResponse(401, "unauthorized", "Sign in to manage saved trips.");

  const { error } = await supabase.from("saved_trips").delete().eq("id", id);
  if (error) return errorResponse(500, "delete_failed", "Could not remove this trip.");
  return Response.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
}
