import type { Region } from "./shared";

/** A deterministic packing-list generator. General suggestions only; no I/O. */

export const ACTIVITIES = ["city", "temples", "beach", "trek", "snow", "wildlife"] as const;
export type Activity = (typeof ACTIVITIES)[number];

export const GROUPS = ["Documents", "Clothing", "Health", "Gadgets", "Extras"] as const;
export type Group = (typeof GROUPS)[number];

export interface PackItem {
  id: string;
  label: string;
  group: Group;
  why?: string;
}

export interface PackingInput {
  stateId: string;
  region: Region;
  month: number; // 0 = Jan
  days: number;
  tip: string | null;
  activities: Activity[];
}

const HIGH_ALTITUDE = new Set(["himachal-pradesh", "uttarakhand", "jammu-and-kashmir", "ladakh", "sikkim", "arunachal-pradesh"]);
const ISLAND_OR_BEACH = new Set(["goa", "andaman-and-nicobar-islands", "lakshadweep"]);

export function packingList(input: PackingInput): PackItem[] {
  const days = Math.max(1, Math.min(30, Math.round(input.days)));
  const items: PackItem[] = [];
  const add = (id: string, label: string, group: Group, why?: string) => {
    if (!items.some((i) => i.id === id)) items.push({ id, label, group, why });
  };
  const has = (a: Activity) => input.activities.includes(a);
  const m = input.month;
  const high = HIGH_ALTITUDE.has(input.stateId);
  const monsoon = m >= 5 && m <= 8 && input.stateId !== "ladakh";
  const winter = m === 11 || m <= 1;
  const cold = high || (winter && ["north", "central", "northeast"].includes(input.region)) || has("snow");
  const hot = !high && m >= 3 && m <= 5;

  add("id", "Photo ID (Aadhaar, passport or driving licence)", "Documents");
  add("tickets", "Tickets and stay bookings (offline copies)", "Documents");
  add("cash", "Some cash in small notes", "Documents", "Autos and small shops don't always take UPI");
  if (input.tip && /permit/i.test(input.tip)) add("permit", "Travel permit", "Documents", input.tip);

  const tops = Math.min(days, 7);
  add("tops", `T-shirts / tops × ${tops}`, "Clothing");
  add("bottoms", `Trousers / bottoms × ${Math.max(1, Math.ceil(tops / 2))}`, "Clothing");
  add("inner", `Innerwear and socks × ${Math.min(days + 1, 8)}`, "Clothing");
  add("shoes", "Comfortable walking shoes", "Clothing");
  add("sleep", "Sleepwear", "Clothing");
  if (days >= 5) add("laundry", "Laundry bag and detergent sachets", "Extras", `${days} days: plan one wash`);

  add("meds", "Your regular medicines", "Health");
  add("firstaid", "Basic first-aid kit (plasters, antiseptic, paracetamol)", "Health");
  add("sanitiser", "Hand sanitiser and tissues", "Health");
  add("bottle", "Reusable water bottle", "Extras");

  add("phone", "Phone and charger", "Gadgets");
  add("powerbank", "Power bank", "Gadgets");

  if (monsoon) {
    add("rain", "Raincoat or compact umbrella", "Clothing", "Monsoon months: showers are likely");
    add("quickdry", "Quick-dry clothes", "Clothing");
    add("drybag", "Waterproof pouch for phone and documents", "Gadgets");
    add("repellent", "Mosquito repellent", "Health");
  }
  if (cold) {
    add("thermals", "Thermal innerwear", "Clothing", high ? "High altitude: nights get cold" : "Winter nights get cold");
    add("jacket", "Warm jacket", "Clothing");
    add("woollens", "Woollen cap and gloves", "Clothing");
  }
  if (hot) {
    add("cotton", "Light cotton clothes", "Clothing", "Summer heat");
    add("ors", "ORS sachets", "Health", "Stay hydrated in the heat");
  }
  if (hot || has("beach") || has("snow") || high || ISLAND_OR_BEACH.has(input.stateId)) {
    add("sunscreen", "Sunscreen (SPF 30+)", "Health");
    add("sunglasses", "Sunglasses", "Extras");
    add("hat", "Cap or hat", "Clothing");
  }
  if (input.stateId === "ladakh") {
    add("lipbalm", "Lip balm and moisturiser", "Health", "Very dry air");
    add("altitude", "Rest day for acclimatising", "Health", "Spend 24–48 h in Leh first; ask a doctor about altitude sickness");
  }
  if (has("beach") || ISLAND_OR_BEACH.has(input.stateId)) {
    add("swim", "Swimwear", "Clothing");
    add("flipflops", "Flip-flops", "Clothing");
  }
  if (has("temples")) {
    add("modest", "Clothes covering shoulders and knees", "Clothing", "Many temples have a dress code");
    add("scarf", "Scarf or dupatta", "Clothing");
    add("socks", "Spare socks for hot temple floors", "Clothing");
  }
  if (has("trek")) {
    add("trekshoes", "Trekking shoes with grip", "Clothing");
    add("daypack", "Daypack", "Extras");
    add("torch", "Torch or headlamp", "Gadgets");
  }
  if (has("snow")) add("snowboots", "Snow boots (often rentable locally)", "Clothing");
  if (has("wildlife")) {
    add("neutral", "Neutral-coloured clothes", "Clothing", "Bright colours disturb animals");
    add("binoculars", "Binoculars", "Gadgets");
  }
  if (has("city")) add("daybag", "Small day bag that zips shut", "Extras", "Crowded metros and markets");

  return items;
}
