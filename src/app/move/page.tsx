import type { Metadata } from "next";
import { MoveView } from "@/components/move/MoveView";
import { firstParam, isHHMM } from "@/components/format";

export const metadata: Metadata = {
  title: "Move",
  description: "Compare metro, bus, auto, cab and walking for one trip on fare, time, estimated traffic and CO2.",
};

const ID = /^[a-z0-9_-]{1,64}$/;

export default async function MovePage(props: PageProps<"/move">) {
  const sp = await props.searchParams;
  const from = firstParam(sp.from);
  const to = firstParam(sp.to);
  const at = firstParam(sp.at);
  const initial = {
    from: from && ID.test(from) ? from : "blr_airport",
    to: to && ID.test(to) ? to : "indiranagar",
    at: isHHMM(at) ? at : "22:00",
  };
  return <MoveView key={`${initial.from}|${initial.to}|${initial.at}`} initial={initial} />;
}
