import type { City } from "@/lib/schemas";
import type { Tariffs } from "@/lib/seed/load";

/**
 * Which modes the transport engine may offer in a city. Pure (no I/O).
 *
 * Metro: only when the city's tariff has an active fare table (cities without
 * a seeded network use `activeTable: "none"`). The scorer additionally needs
 * both endpoints to carry a seeded `metroStation`.
 *
 * Auto: the tariff schema has no availability flag, so the cities whose
 * tariff notes say there are no autos (hill roads, or union taxis only) are listed here.
 * Proposal for the data owner: add `auto.available` to tariffs.json and drop
 * this list.
 */
const NO_AUTO_CITIES: ReadonlySet<City> = new Set<City>(["darjeeling", "shimla", "leh"]);

export function metroAvailable(t: Pick<Tariffs, "metro">): boolean {
  return t.metro.activeTable !== "none" && t.metro.slabs.length > 0;
}

export function autoAvailable(city: City): boolean {
  return !NO_AUTO_CITIES.has(city);
}
