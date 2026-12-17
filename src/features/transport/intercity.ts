import type { City } from "@/lib/schemas";

const operators = {
  rail: { mode: "train", name: "IRCTC", href: "https://www.irctc.co.in/nget/train-search" },
  ksrtc: { mode: "bus", name: "Karnataka KSRTC", href: "https://ksrtc.in/" },
  msrtc: { mode: "bus", name: "MSRTC", href: "https://msrtc.maharashtra.gov.in/GeneralPages/Home.aspx" },
  tnstc: { mode: "bus", name: "TNSTC / SETC", href: "https://www.tnstc.in/" },
} as const;

type Operator = keyof typeof operators;
type Corridor = {
  cities: readonly [City, City];
  stations?: readonly [string, string];
  operators: readonly Operator[];
};

/** A starter directory of city pairs and operator search links. No timetable or fare feed. */
const corridors: readonly Corridor[] = [
  { cities: ["bengaluru", "mysuru"], stations: ["SBC", "MYS"], operators: ["rail", "ksrtc"] },
  { cities: ["bengaluru", "chennai"], stations: ["SBC", "MAS"], operators: ["rail", "ksrtc", "tnstc"] },
  { cities: ["bengaluru", "hyderabad"], stations: ["SBC", "KCG"], operators: ["rail", "ksrtc"] },
  { cities: ["mumbai", "pune"], stations: ["CSMT", "PUNE"], operators: ["rail", "msrtc"] },
  { cities: ["delhi", "agra"], stations: ["NDLS", "AGC"], operators: ["rail"] },
  { cities: ["delhi", "jaipur"], stations: ["DEE", "JP"], operators: ["rail"] },
  { cities: ["chennai", "puducherry"], operators: ["tnstc"] },
];

export function intercityOptions(from: City, to: City) {
  if (from === to) return [];
  const corridor = corridors.find(({ cities: [a, b] }) => (from === a && to === b) || (from === b && to === a));
  if (!corridor) return [];
  return corridor.operators.map((id) => {
    const operator = operators[id];
    const stations = operator.mode === "train" ? corridor.stations : undefined;
    return {
      id,
      ...operator,
      stations: stations && (from === corridor.cities[0] ? stations : [stations[1], stations[0]]),
    };
  });
}

export function intercityDestinations(from: City) {
  return corridors.flatMap(({ cities: [a, b] }) => from === a ? [b] : from === b ? [a] : []);
}
