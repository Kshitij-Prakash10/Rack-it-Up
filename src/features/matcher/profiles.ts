import { z } from "zod";
import { Profile, type City } from "@/lib/schemas";
import bengaluruProfiles from "../../../data/seed/bengaluru/profiles.json";

/** Seeded fictional profiles, bundled statically and validated once at load. */
const BY_CITY: Partial<Record<City, Profile[]>> = {
  bengaluru: z.array(Profile).parse(bengaluruProfiles),
};

export function getProfiles(city: City): Profile[] {
  return BY_CITY[city] ?? [];
}
