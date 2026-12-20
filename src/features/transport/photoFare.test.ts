import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/ai/client", () => ({ generateFromImage: async () => null }));

const { PhotoRead, sampleReading, verdictFor, checkVehicle, SAMPLE_DIGEST } = await import("./photoFare");
const { POST } = await import("@/app/api/transport/fare-photo/route");

const LEG = {
  city: "bengaluru" as const, fromLandmarkId: "blr_airport", toLandmarkId: "indiranagar", from: null, to: null,
  departAt: "22:00", preference: "balanced" as const, safety: "standard" as const, partySize: 1, rainCheck: false,
};
const sampleBytes = readFileSync("public/samples/taxi-meter-sample.jpg");

describe("photo fare check", () => {
  it("the saved sample reading belongs to the bundled sample photo", () => {
    expect(createHash("sha256").update(sampleBytes).digest("hex")).toBe(SAMPLE_DIGEST);
    expect(sampleReading(SAMPLE_DIGEST)?.amountInr).toBe(2650);
    expect(sampleReading("0".repeat(64))).toBeNull();
  });

  it("taxi meters are checked as cabs; buses are not checked", () => {
    const read = PhotoRead.parse({ readable: true, kind: "meter", vehicle: "taxi", amountInr: 100, distanceKm: null, text: null });
    expect(checkVehicle(read)).toBe("cab");
    expect(checkVehicle({ ...read, vehicle: "bus" })).toBeNull();
  });

  it("code, not the model, decides the verdict", async () => {
    const read = sampleReading(SAMPLE_DIGEST)!;
    const v = await verdictFor(read, LEG, { source: "sample", provider: null, network: false });
    expect(v.reason).toBe("ok");
    expect(v.check?.quotedInr).toBe(2650);
    expect(v.check!.quotedInr).toBeGreaterThan(v.check!.expectedMaxInr);
    expect(v.check?.overInr).toBe(2650 - v.check!.expectedMaxInr);
    const unreadable = await verdictFor({ ...read, readable: false }, LEG, { source: "live", provider: "x", network: false });
    expect(unreadable.reason).toBe("unreadable");
    const noAuto = await verdictFor({ ...read, vehicle: "auto" }, LEG, { source: "live", provider: "x", network: false });
    expect(noAuto.reason).toBe("vehicle_unavailable");
  });

  it("route: with no model, the sample photo still works and other photos get a clear 503", async () => {
    const call = (image: string) => POST(new Request("http://x/api/transport/fare-photo", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...LEG, image, mediaType: "image/jpeg" }),
    }));
    const ok = await call(sampleBytes.toString("base64"));
    expect(ok.status).toBe(200);
    const body = await ok.json();
    expect(body.source).toBe("sample");
    expect(body.fallbackUsed).toBe(true);
    const other = await call(Buffer.alloc(200, 7).toString("base64"));
    expect(other.status).toBe(503);
    expect((await other.json()).error.code).toBe("photo_unavailable");
  });
});
