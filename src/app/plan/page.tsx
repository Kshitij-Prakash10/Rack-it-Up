import { getMessages } from "@/i18n/server";
import type { Metadata } from "next";
import { PlanHandoff } from "@/components/plan/handoff/PlanHandoff";
import { isHandoffToken, normalizeQuery } from "@/components/plan/handoff/store";
import { firstParam } from "@/components/format";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.titles.plan, description: t.titles.planDesc };
}

export default async function PlanPage(props: PageProps<"/plan">) {
  const sp = await props.searchParams;
  // `?q=` is the legacy link format; new links carry only an opaque one-time token (`?h=`).
  const q = normalizeQuery(firstParam(sp.q) ?? "");
  const h = firstParam(sp.h);
  const token = isHandoffToken(h) ? h : null;
  return <PlanHandoff key={`${q}|${token ?? ""}`} legacyQuery={q} token={token} />;
}
