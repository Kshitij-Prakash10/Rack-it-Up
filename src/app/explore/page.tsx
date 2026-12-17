import { getMessages } from "@/i18n/server";
import type { Metadata } from "next";
import { ExploreIndia } from "@/components/explore/ExploreIndia";
import { parseTab } from "@/components/explore/tabs";
import { firstParam } from "@/components/format";
import { getAtlas } from "@/features/explore";
import { localizeStates } from "@/i18n/atlas/localize";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.titles.explore, description: t.titles.exploreDesc };
}

export default async function ExplorePage(props: PageProps<"/explore">) {
  const sp = await props.searchParams;
  const { locale } = await getMessages();
  const states = localizeStates(getAtlas().states, locale);
  const wanted = firstParam(sp.state);
  const initialState = wanted && states.some((s) => s.id === wanted) ? wanted : null;
  const initialTab = parseTab(firstParam(sp.tab));
  // Keyed so sidebar links (?tab=quiz) switch tabs on client-side navigation.
  return <ExploreIndia key={`${initialTab}:${initialState ?? ""}`} states={states} initialState={initialState} initialTab={initialTab} />;
}
