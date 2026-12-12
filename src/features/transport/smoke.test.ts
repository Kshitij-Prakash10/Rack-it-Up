import { it } from "vitest";
import { TransportRequest } from "@/lib/schemas";
import { compareLeg } from "./index";

it("smoke", async () => {
  for (const [f, t, at, pref] of [["blr_airport","indiranagar","22:00","balanced"],["blr_airport","indiranagar","03:00","balanced"],["blr_airport","indiranagar","22:00","cheapest"],["blr_airport","indiranagar","03:00","fastest"],["cubbon_park","mg_road","22:00","balanced"],["cubbon_park","mg_road","14:00","balanced"],["majestic","indiranagar","09:00","balanced"],["koramangala","church_street","19:00","balanced"]]) {
    const r = await compareLeg(TransportRequest.parse({ city: "bengaluru", fromLandmarkId: f, toLandmarkId: t, departAt: at, preference: pref }));
    console.log(`\n${f}→${t} ${at} ${pref} [${r.routingSource}]`);
    for (const o of r.options) console.log(`  #${o.rank} ${o.label.padEnd(26)} ₹${o.costMinInr}-${o.costMaxInr}${o.costEstimated?" est":""} ${o.minutes}min walk${o.walkMeters} co2 ${o.co2g} score ${o.score} pen ${JSON.stringify(o.penalties)} ${o.excludedReason ?? ""}`);
    console.log("  reason:", r.reason);
  }
});
