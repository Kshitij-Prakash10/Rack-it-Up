import type { Metadata } from "next";
import { ExploreIndia } from "@/components/explore/ExploreIndia";
import { parseTab } from "@/components/explore/tabs";
import { firstParam } from "@/components/format";
import { getAtlas } from "@/features/explore";

export const metadata: Metadata = {
  title: "Explore India",
  description: "All 28 states and 8 union territories: an interactive tile map, swipeable city cards, a spin-the-wheel trip picker and a guess-the-state quiz.",
};

export default async function ExplorePage(props: PageProps<"/explore">) {
  const sp = await props.searchParams;
  const { states } = getAtlas();
  const wanted = firstParam(sp.state);
  const initialState = wanted && states.some((s) => s.id === wanted) ? wanted : null;
  const initialTab = parseTab(firstParam(sp.tab));
  // Keyed so sidebar links (?tab=quiz) switch tabs on client-side navigation.
  return <ExploreIndia key={`${initialTab}:${initialState ?? ""}`} states={states} initialState={initialState} initialTab={initialTab} />;
}
