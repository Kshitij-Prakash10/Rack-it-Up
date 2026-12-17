import { getMessages } from "@/i18n/server";
import type { Metadata } from "next";
import { SeasonFinder } from "@/components/tools/SeasonFinder";
import { firstParam } from "@/components/format";
import { getAtlas } from "@/features/explore";
import { localizeStates } from "@/i18n/atlas/localize";
import { currentMonthIST } from "@/features/explore/seasons";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.titles.seasons, description: t.titles.seasonsDesc };
}

export default async function SeasonsPage(props: PageProps<"/seasons">) {
  const m = Number(firstParam((await props.searchParams).m));
  const month = Number.isInteger(m) && m >= 1 && m <= 12 ? m - 1 : currentMonthIST();
  const { locale } = await getMessages();
  return <SeasonFinder key={month} states={localizeStates(getAtlas().states, locale)} initialMonth={month} />;
}
