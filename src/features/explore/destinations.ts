import type { City } from "@/lib/schemas";
import { CITY_INFO } from "@/lib/seed/cities";
import type { AtlasCity } from "./atlas";

interface DestinationRoute {
  city: City;
  from: string;
  fromName: string;
  to: string;
  toName: string;
  category: "heritage" | "nature" | "beach" | "spiritual" | "market" | "transport";
  /** Use a tested planner alias when this stop is supported by the itinerary builder. */
  planStop?: string;
}

/** Exact stops within each pricing region. See destinations.test.ts for seed and route validation. */
export const destinationRoutes: Readonly<Partial<Record<string, DestinationRoute>>> = {
  "tamil-nadu/mahabalipuram": { city: "chennai", from: "maa_tambaram", fromName: "Tambaram Railway Station", to: "maa_mahabalipuram", toName: "Shore Temple", category: "heritage", planStop: "Mahabalipuram" },
  "uttar-pradesh/sarnath": { city: "varanasi", from: "vns_junction", fromName: "Varanasi Junction", to: "vns_sarnath", toName: "Dhamek Stupa", category: "heritage", planStop: "Sarnath" },
  "uttar-pradesh/fatehpur-sikri": { city: "agra", from: "agr_cantt", fromName: "Agra Cantt Station", to: "agr_fatehpur", toName: "Fatehpur Sikri", category: "heritage", planStop: "Fatehpur Sikri" },
  "goa/old-goa": { city: "goa", from: "goi_karmali", fromName: "Karmali Railway Station", to: "goi_old_goa", toName: "Basilica of Bom Jesus", category: "heritage", planStop: "Basilica of Bom Jesus" },
  "goa/panaji": { city: "goa", from: "goi_kadamba", fromName: "Panaji Kadamba Bus Stand", to: "goi_panaji", toName: "Fontainhas", category: "heritage" },
  "goa/mapusa": { city: "goa", from: "goi_kadamba", fromName: "Panaji Kadamba Bus Stand", to: "goi_mapusa", toName: "Mapusa Market", category: "market", planStop: "Mapusa Market" },
  "goa/margao": { city: "goa", from: "goi_kadamba", fromName: "Panaji Kadamba Bus Stand", to: "goi_madgaon", toName: "Madgaon Railway Station", category: "transport" },
  "goa/vasco-da-gama": { city: "goa", from: "goi_airport", fromName: "Dabolim Airport", to: "goi_vasco", toName: "Vasco da Gama Railway Station", category: "transport" },
  "delhi/new-delhi": { city: "delhi", from: "del_ndls", fromName: "New Delhi Railway Station", to: "del_india_gate", toName: "India Gate", category: "heritage", planStop: "India Gate" },
  "delhi/old-delhi": { city: "delhi", from: "del_old_delhi_stn", fromName: "Old Delhi Junction", to: "del_red_fort", toName: "Red Fort", category: "heritage", planStop: "Red Fort" },
  "delhi/mehrauli": { city: "delhi", from: "del_nizamuddin_stn", fromName: "Hazrat Nizamuddin Railway Station", to: "del_qutub", toName: "Qutub Minar", category: "heritage", planStop: "Qutub Minar" },
  "gujarat/gandhinagar": { city: "ahmedabad", from: "amd_airport", fromName: "Ahmedabad Airport", to: "amd_akshardham", toName: "Swaminarayan Akshardham", category: "spiritual", planStop: "Akshardham" },
  "kerala/varkala": { city: "thiruvananthapuram", from: "tvm_varkala_station", fromName: "Varkala Sivagiri Railway Station", to: "tvm_varkala", toName: "Papanasam Beach", category: "beach", planStop: "Varkala" },
  "odisha/puri": { city: "bhubaneswar", from: "bbi_puri_station", fromName: "Puri Railway Station", to: "bbi_puri_jagannath", toName: "Jagannath Temple", category: "spiritual", planStop: "Jagannath Temple" },
  "odisha/konark": { city: "bhubaneswar", from: "bbi_puri_station", fromName: "Puri Railway Station", to: "bbi_konark", toName: "Konark Sun Temple", category: "heritage", planStop: "Konark Sun Temple" },
  "uttarakhand/haridwar": { city: "rishikesh", from: "rsk_airport", fromName: "Jolly Grant Airport", to: "rsk_haridwar_stn", toName: "Haridwar Junction", category: "transport" },
  "goa/colva": { city: "goa", from: "goi_madgaon", fromName: "Madgaon Railway Station", to: "goi_colva", toName: "Colva Beach", category: "beach", planStop: "Colva Beach" },
  "karnataka/ranganathittu": { city: "mysuru", from: "mys_station", fromName: "Mysuru Junction", to: "mys_ranganathittu", toName: "Ranganathittu Bird Sanctuary", category: "nature", planStop: "Ranganathittu" },
  "karnataka/srirangapatna": { city: "mysuru", from: "mys_station", fromName: "Mysuru Junction", to: "mys_srirangapatna", toName: "Daria Daulat Bagh", category: "heritage", planStop: "Srirangapatna" },
  "kerala/mattancherry": { city: "kochi", from: "cok_ernakulam", fromName: "Ernakulam Junction", to: "cok_mattancherry", toName: "Mattancherry Palace", category: "heritage", planStop: "Mattancherry" },
  "rajasthan/amer": { city: "jaipur", from: "jai_station", fromName: "Jaipur Junction", to: "jai_amber", toName: "Amber Fort", category: "heritage", planStop: "Amber Fort" },
  "uttar-pradesh/sikandra": { city: "agra", from: "agr_cantt", fromName: "Agra Cantt Station", to: "agr_sikandra", toName: "Akbar's Tomb", category: "heritage", planStop: "Sikandra" },
};

export function destinationLinks(id: string, destination: Pick<AtlasCity, "live">, planQuery: (city: string) => string) {
  const route = destinationRoutes[id];
  const city = route?.city ?? destination.live;
  const query = city && (!route || route.planStop)
    ? [planQuery(CITY_INFO[city].label), route?.planStop && `go to ${route.planStop}`].filter(Boolean).join(", ")
    : null;

  return {
    city,
    route,
    planHref: query ? `/plan?q=${encodeURIComponent(query)}` : null,
    moveHref: city ? `/move?${new URLSearchParams(route
      ? { city, from: route.from, to: route.to, at: "10:00" }
      : { city })}` : null,
  };
}
