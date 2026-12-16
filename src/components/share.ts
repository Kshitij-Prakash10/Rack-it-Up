import type { Itinerary } from "@/lib/schemas";

/** Opens WhatsApp with the text filled in; the user picks who gets it. */
export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** A short, readable summary of a plan: the stops for each day, then the total. */
export function planShareText(
  itinerary: Pick<Itinerary, "days" | "items">,
  labels: { heading: string; day: (d: number) => string; total: string; estimates: string },
  link: string,
): string {
  const lines = [labels.heading];
  for (let day = 1; day <= itinerary.days; day++) {
    const items = itinerary.items.filter((i) => i.day === day).sort((a, b) => a.order - b.order);
    const stops = items.filter((i) => i.kind === "visit" || i.kind === "food" || (i.kind === "stay" && (i.estCostInr ?? 0) > 0));
    // A plain A-to-B trip has no activities, so list its two ends instead.
    const shown = stops.length ? stops : items;
    if (shown.length) lines.push(`${labels.day(day)}: ${shown.map((i) => i.title).join(" → ")}`);
  }
  lines.push(labels.total, labels.estimates, link);
  return lines.join("\n");
}

/** Night hours used across the app: 21:00 to 05:00. */
export function isLateRide(at: string): boolean {
  return at >= "21:00" || at < "05:00";
}
