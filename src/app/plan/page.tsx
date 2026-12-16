import { getMessages } from "@/i18n/server";
import type { Metadata } from "next";
import { PlanView } from "@/components/plan/PlanView";
import { firstParam } from "@/components/format";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.titles.plan, description: t.titles.planDesc };
}

export default async function PlanPage(props: PageProps<"/plan">) {
  const sp = await props.searchParams;
  const q = (firstParam(sp.q) ?? "").trim().slice(0, 500);
  return <PlanView key={q} initialQuery={q} />;
}
