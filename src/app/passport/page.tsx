import { getMessages } from "@/i18n/server";
import type { Metadata } from "next";
import { Passport } from "@/components/tools/Passport";
import { getAtlas } from "@/features/explore";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.titles.passport, description: t.titles.passportDesc };
}

export default function PassportPage() {
  return <Passport states={getAtlas().states} />;
}
