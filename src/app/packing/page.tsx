import { getMessages } from "@/i18n/server";
import type { Metadata } from "next";
import { PackingList } from "@/components/tools/PackingList";
import { getAtlas } from "@/features/explore";
import { localizeStates } from "@/i18n/atlas/localize";
import { currentMonthIST } from "@/features/explore/seasons";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.titles.packing, description: t.titles.packingDesc };
}

export default async function PackingPage() {
  const { locale } = await getMessages();
  return <PackingList states={localizeStates(getAtlas().states, locale)} defaultMonth={currentMonthIST()} />;
}
