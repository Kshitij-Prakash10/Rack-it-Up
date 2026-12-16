import type { Metadata } from "next";
import { Passport } from "@/components/tools/Passport";
import { getAtlas } from "@/features/explore";

export const metadata: Metadata = {
  title: "Travel passport",
  description: "Stamp every Indian state and union territory you've visited and unlock badges.",
};

export default function PassportPage() {
  return <Passport states={getAtlas().states} />;
}
