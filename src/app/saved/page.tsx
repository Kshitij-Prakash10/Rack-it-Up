import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SavedTripsList, type SavedTripCardData } from "@/components/auth/SavedTripsList";
import { Card } from "@/components/ui";
import { Itinerary } from "@/lib/schemas";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Saved trips" };
export const dynamic = "force-dynamic";

export default async function SavedPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return (
      <Card className="mx-auto max-w-2xl p-6">
        <h1 className="text-3xl font-extrabold">Connect your account</h1>
        <p className="mt-2 text-ink-soft">Saved trips need a Supabase project. Follow the setup guide and add the two public values to .env.local.</p>
        <div className="mt-4 space-y-2 text-sm text-ink-soft">
          <p>To enable accounts, create a Supabase project, run the SQL migration at <code>supabase/migrations/20261213_saved_trips.sql</code>, and add the Project URL and publishable key to <code>.env.local</code>.</p>
          <p>Then add <code>http://localhost:3000/auth/callback</code> to Supabase Auth&apos;s allowed redirect URLs. Full setup steps are in <code>supabase/README.md</code> in the repository.</p>
        </div>
      </Card>
    );
  }

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login?next=%2Fsaved");

  const { data, error } = await supabase
    .from("saved_trips")
    .select("id,title,city,original_query,created_at,itinerary")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return (
      <Card className="mx-auto max-w-2xl p-6">
        <h1 className="text-2xl font-bold">Saved trips are not ready yet</h1>
        <p className="mt-2 text-ink-soft">Run the SQL migration in supabase/migrations/20261213_saved_trips.sql, then refresh this page.</p>
      </Card>
    );
  }

  const trips: SavedTripCardData[] = (data ?? []).flatMap((row) => {
    const itinerary = Itinerary.safeParse(row.itinerary);
    if (!itinerary.success) return [];
    return [{
      id: row.id,
      title: row.title,
      city: row.city,
      original_query: row.original_query,
      created_at: row.created_at,
      itinerary: { days: itinerary.data.days, totals: { totalInr: itinerary.data.totals.totalInr } },
    }];
  });

  return <SavedTripsList initialTrips={trips} />;
}
