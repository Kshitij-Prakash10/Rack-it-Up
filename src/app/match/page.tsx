import { getMessages } from "@/i18n/server";
import type { Metadata } from "next";
import { MatchView } from "@/components/match/MatchView";
import { MatchUnavailable } from "@/components/match/MatchUnavailable";
import { parseMatchParams } from "@/components/match/params";
import { firstParam } from "@/components/format";
import { City } from "@/lib/schemas";
import { getLandmark } from "@/lib/seed/load";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.titles.match, description: t.titles.matchDesc };
}

const isCity = (v: string): v is City => City.safeParse(v).success;
const cityOf = (id: string) => City.options.find((c) => getLandmark(c, id) !== undefined);

export default async function MatchPage(props: PageProps<"/match">) {
  const sp = await props.searchParams;
  const entry = parseMatchParams(
    { city: firstParam(sp.city), from: firstParam(sp.from), to: firstParam(sp.to), at: firstParam(sp.at) },
    { inBengaluru: (id) => getLandmark("bengaluru", id) !== undefined, cityOf, isCity },
  );
  if (!entry.ok) return <MatchUnavailable reason={entry.reason} moveHref={entry.moveHref} />;
  const { initial } = entry;
  return <MatchView key={`${initial.from}|${initial.to}|${initial.at}`} initial={initial} />;
}
