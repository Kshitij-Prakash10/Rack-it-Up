import type { Metadata } from "next";
import { PlanView } from "@/components/plan/PlanView";
import { firstParam } from "@/components/format";

export const metadata: Metadata = {
  title: "Plan",
  description: "Turn one sentence into a day-by-day plan with every ride priced and a budget you can drag.",
};

export default async function PlanPage(props: PageProps<"/plan">) {
  const sp = await props.searchParams;
  const q = (firstParam(sp.q) ?? "").trim().slice(0, 500);
  return <PlanView key={q} initialQuery={q} />;
}
