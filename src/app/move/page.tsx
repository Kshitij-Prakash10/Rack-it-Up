import { getMessages } from "@/i18n/server";
import type { Metadata } from "next";
import { MoveView } from "@/components/move/MoveView";
import { parseMoveParams } from "@/components/move/params";
import type { SourceNames } from "@/components/move/labels";
import { firstParam } from "@/components/format";
import { City } from "@/lib/schemas";
import { getTariffs } from "@/lib/seed/load";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.titles.move, description: t.titles.moveDesc };
}

// Publisher names for the fare sources, so option cards don't show raw seed IDs.
const SOURCE_NAMES: SourceNames = Object.fromEntries(
  City.options.flatMap((city) => getTariffs(city).sources).map((s) => [s.id, { publisher: s.publisher, title: s.title }]),
);

export default async function MovePage(props: PageProps<"/move">) {
  const sp = await props.searchParams;
  const initial = parseMoveParams({
    city: firstParam(sp.city),
    fromCity: firstParam(sp.fromCity),
    toCity: firstParam(sp.toCity),
    from: firstParam(sp.from),
    to: firstParam(sp.to),
    at: firstParam(sp.at),
    party: firstParam(sp.party),
    pref: firstParam(sp.pref),
    safety: firstParam(sp.safety),
  });
  const key = [initial.city, initial.toCity, initial.cityInvalid, initial.from, initial.to, initial.at, initial.partySize, initial.preference, initial.safety].join("|");
  return <MoveView key={key} initial={initial} sourceNames={SOURCE_NAMES} />;
}
