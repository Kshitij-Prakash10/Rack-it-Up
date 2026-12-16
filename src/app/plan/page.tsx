import type { Metadata } from "next";
import { PlanHandoff } from "@/components/plan/handoff/PlanHandoff";
import { isHandoffToken, normalizeQuery } from "@/components/plan/handoff/store";
import { firstParam } from "@/components/format";

export const metadata: Metadata = {
  title: "Plan",
  description: "Turn one sentence into a day-by-day plan with every ride priced and a budget you can drag.",
};

export default async function PlanPage(props: PageProps<"/plan">) {
  const sp = await props.searchParams;
  // `?q=` is the legacy link format; new links carry only an opaque one-time token (`?h=`).
  const q = normalizeQuery(firstParam(sp.q) ?? "");
  const h = firstParam(sp.h);
  const token = isHandoffToken(h) ? h : null;
  return <PlanHandoff key={`${q}|${token ?? ""}`} legacyQuery={q} token={token} />;
}
