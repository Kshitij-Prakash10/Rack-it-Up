import { getMessages } from "@/i18n/server";
import type { Metadata } from "next";
import { PackingList } from "@/components/tools/PackingList";
import { getAtlas } from "@/features/explore";
import { currentMonthIST } from "@/features/explore/seasons";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.titles.packing, description: t.titles.packingDesc };
}

export default function PackingPage() {
  return <PackingList states={getAtlas().states} defaultMonth={currentMonthIST()} />;
}
