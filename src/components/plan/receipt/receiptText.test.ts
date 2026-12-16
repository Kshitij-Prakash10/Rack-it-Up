import { describe, expect, it } from "vitest";
import { Itinerary } from "@/lib/schemas";
import { MESSAGES } from "@/i18n/messages";
import { LOCALES } from "@/i18n/config";
import { RECEIPT_COPY } from "./copy";
import { FIXTURE_NAMES, RECEIPT_FIXTURE } from "./fixture";
import { buildReceipt, formatReceiptText } from "./receiptText";

const nameOf = (id: string) => FIXTURE_NAMES[id] ?? id;
const t = MESSAGES.en;
const rc = RECEIPT_COPY.en;

function receipt(partySize = 3, budgetInr: number | null = 3000) {
  return buildReceipt(RECEIPT_FIXTURE, { partySize, budgetInr, nameOf });
}

describe("trip receipt text", () => {
  it("uses a schema-valid fixture", () => {
    expect(Itinerary.safeParse(RECEIPT_FIXTURE).success).toBe(true);
  });

  it("prints the plan's own totals, never a re-added sum", () => {
    const m = receipt();
    expect(m.totals).toEqual(RECEIPT_FIXTURE.totals);
    const text = formatReceiptText(m, t, rc);
    expect(text).toContain("Trip total: ₹2,117");
    expect(text).toContain("Stay, activities & food: ₹1,890");
    expect(text).toContain("Getting around: ₹227");
    // Naive sums of the rows (630 activities, 2,857 grand total) must not appear.
    expect(text).not.toContain("₹630");
    expect(text).not.toContain("₹857");
  });

  it("splits the plan total per head with Math.ceil, only for groups", () => {
    expect(receipt(3).perHeadInr).toBe(Math.ceil(2117 / 3));
    expect(formatReceiptText(receipt(3), t, rc)).toContain("Each of 3 pays: ₹706 (trip total ÷ people, rounded up)");
    expect(receipt(1).perHeadInr).toBeNull();
    expect(formatReceiptText(receipt(1), t, rc)).not.toContain("Each of");
  });

  it("lists every leg's fare, time, place and mode in day order", () => {
    const text = formatReceiptText(receipt(), t, rc);
    expect(text).toContain("  08:40 · Metro + walk · Indiranagar → Cubbon Park · Metro · ₹40 ~₹ est. · 25 min · 120 g CO2");
    expect(text).toContain("  12:30 · Walk · Cubbon Park → Church Street · Walk · ₹0 · 14 min · 0 g CO2");
    expect(text).toContain("  09:10 · Auto · Indiranagar → Bangalore Palace · Auto · ₹187 ~₹ est. · 32 min · 1.5 kg CO2");
    expect(text).toContain("  Morning · Cubbon Park · Free");
    expect(text).toContain("  Afternoon · Lunch on Church Street · Church Street · ₹350 ~₹ est.");
    const lines = text.split("\n");
    expect(lines.indexOf("Day 1")).toBeLessThan(lines.indexOf("Day 2"));
    // Ride to Cubbon Park comes before the Cubbon Park stop.
    expect(text.indexOf("08:40")).toBeLessThan(text.indexOf("Morning · Cubbon Park"));
  });

  it("keeps estimate labels, budget check, CO2, disclaimer and attribution", () => {
    const text = formatReceiptText(receipt(), t, rc);
    expect(text).toContain("~₹ est.");
    expect(text).toContain(t.totals.estimates);
    expect(text).toContain("Budget: ₹3,000 · ₹883 under budget");
    expect(text).toContain("CO2: 1.6 kg vs 5.0 kg all-cab · estimated");
    expect(text).toContain("Not a booking or a bill.");
    expect(text).toContain("© OpenStreetMap contributors (OSRM)");
    expect(text).toContain("Open-Meteo (CC BY 4.0)");
    expect(text).toContain("City: Bengaluru · Days: 2 · People: 3");
  });

  it("reads over and no-budget states", () => {
    expect(formatReceiptText(receipt(3, 2000), t, rc)).toContain("Budget: ₹2,000 · ₹117 over budget");
    expect(formatReceiptText(receipt(3, null), t, rc)).toContain("Budget: — · No budget set");
  });

  it("is deterministic and does not mutate the plan", () => {
    const before = JSON.stringify(RECEIPT_FIXTURE);
    const a = formatReceiptText(receipt(), t, rc);
    const b = formatReceiptText(receipt(), t, rc);
    expect(a).toBe(b);
    expect(JSON.stringify(RECEIPT_FIXTURE)).toBe(before);
  });

  it("formats in every UI language with that language's estimate label", () => {
    for (const locale of LOCALES) {
      const text = formatReceiptText(receipt(), MESSAGES[locale], RECEIPT_COPY[locale]);
      expect(text).toContain(MESSAGES[locale].common.est);
      expect(text).toContain("₹2,117");
      expect(text).toContain("Open-Meteo (CC BY 4.0)");
    }
  });
});
