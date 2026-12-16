import type { Metadata } from "next";
import { MoveView } from "@/components/move/MoveView";
import { parseMoveParams } from "@/components/move/params";
import type { SourceNames } from "@/components/move/labels";
import { firstParam } from "@/components/format";
import { City, type City as CityT } from "@/lib/schemas";
import { getLandmark, getTariffs, hasTariffs } from "@/lib/seed/load";

export const metadata: Metadata = {
  title: "Move",
  description: "Compare metro, bus, auto, cab and walking for one trip in 11 Indian cities on fare, time, estimated traffic and CO2.",
};

// Publisher names for every city's fare sources, so option cards don't show raw seed IDs.
const SOURCE_NAMES: SourceNames = Object.fromEntries(
  City.options.filter(hasTariffs).flatMap((c) => getTariffs(c).sources.map((s) => [s.id, { publisher: s.publisher, title: s.title }])),
);

/** The seeded city a landmark ID belongs to (IDs are unique across cities). */
function cityOf(id: string): CityT | null {
  return City.options.find((c) => getLandmark(c, id)) ?? null;
}

export default async function MovePage(props: PageProps<"/move">) {
  const sp = await props.searchParams;
  const initial = parseMoveParams(
    {
      city: firstParam(sp.city),
      from: firstParam(sp.from),
      to: firstParam(sp.to),
      at: firstParam(sp.at),
      party: firstParam(sp.party),
      pref: firstParam(sp.pref),
      safety: firstParam(sp.safety),
    },
    cityOf,
  );
  const key = [initial.city, initial.from, initial.to, initial.at, initial.partySize, initial.preference, initial.safety].join("|");
  return <MoveView key={key} initial={initial} sourceNames={SOURCE_NAMES} />;
}
