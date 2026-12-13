import type { Metadata } from "next";
import { MoveView } from "@/components/move/MoveView";
import { parseMoveParams } from "@/components/move/params";
import type { SourceNames } from "@/components/move/labels";
import { firstParam } from "@/components/format";
import { City } from "@/lib/schemas";
import { getTariffs } from "@/lib/seed/load";

export const metadata: Metadata = {
  title: "Move",
  description: "Compare metro, bus, auto, cab and walking for one trip on fare, time, estimated traffic and CO2.",
};

// Publisher names for the fare sources, so option cards don't show raw seed IDs.
const SOURCE_NAMES: SourceNames = Object.fromEntries(
  City.options.flatMap((city) => getTariffs(city).sources).map((s) => [s.id, { publisher: s.publisher, title: s.title }]),
);

export default async function MovePage(props: PageProps<"/move">) {
  const sp = await props.searchParams;
  const initial = parseMoveParams({
    city: firstParam(sp.city),
    from: firstParam(sp.from),
    to: firstParam(sp.to),
    at: firstParam(sp.at),
    party: firstParam(sp.party),
    pref: firstParam(sp.pref),
    safety: firstParam(sp.safety),
  });
  const key = [initial.city, initial.from, initial.to, initial.at, initial.partySize, initial.preference, initial.safety].join("|");
  return <MoveView key={key} initial={initial} sourceNames={SOURCE_NAMES} />;
}
