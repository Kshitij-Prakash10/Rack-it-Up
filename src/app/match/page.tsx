import { getMessages } from "@/i18n/server";
import type { Metadata } from "next";
import { MatchView } from "@/components/match/MatchView";
import { firstParam, isHHMM } from "@/components/format";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.titles.match, description: t.titles.matchDesc };
}

const ID = /^[a-z0-9_-]{1,64}$/;

export default async function MatchPage(props: PageProps<"/match">) {
  const sp = await props.searchParams;
  const from = firstParam(sp.from);
  const to = firstParam(sp.to);
  const at = firstParam(sp.at);
  const initial = {
    from: from && ID.test(from) ? from : "blr_airport",
    to: to && ID.test(to) ? to : "indiranagar",
    at: isHHMM(at) ? at : "22:00",
  };
  return <MatchView key={`${initial.from}|${initial.to}|${initial.at}`} initial={initial} />;
}
