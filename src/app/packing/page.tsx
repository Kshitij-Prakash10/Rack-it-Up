import type { Metadata } from "next";
import { PackingList } from "@/components/tools/PackingList";
import { getAtlas } from "@/features/explore";
import { currentMonthIST } from "@/features/explore/seasons";

export const metadata: Metadata = {
  title: "Packing list",
  description: "A smart packing checklist for any Indian state: season, altitude, permits and activities included.",
};

export default function PackingPage() {
  return <PackingList states={getAtlas().states} defaultMonth={currentMonthIST()} />;
}
