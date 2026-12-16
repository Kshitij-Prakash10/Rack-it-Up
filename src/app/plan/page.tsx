import type { Metadata } from "next";
import { PlanView } from "@/components/plan/PlanView";
import { parseSharedTrip } from "@/components/plan/shareLink";
import { firstParam } from "@/components/format";

export const metadata: Metadata = {
  title: "Plan",
  description: "Turn one sentence into a day-by-day plan with every ride priced and a budget you can drag.",
};

export default async function PlanPage(props: PageProps<"/plan">) {
  const sp = await props.searchParams;
  const q = (firstParam(sp.q) ?? "").trim().slice(0, 500);
  const shared = parseSharedTrip({
    days: firstParam(sp.days),
    budget: firstParam(sp.budget),
    party: firstParam(sp.party),
    pref: firstParam(sp.pref),
    safety: firstParam(sp.safety),
    newBudget: firstParam(sp.newBudget),
  });
  return <PlanView key={JSON.stringify([q, shared])} initialQuery={q} shared={shared} />;
}
