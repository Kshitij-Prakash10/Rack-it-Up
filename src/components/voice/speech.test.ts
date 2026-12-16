import { describe, expect, it } from "vitest";
import { acceptPhrase, joinTranscript, speechLang, vadStart, vadStep, voiceErrorMessage, type VadState } from "./speech";

describe("speech helpers", () => {
  it("maps prompt languages to Indian speech locales", () => {
    expect(speechLang("en")).toBe("en-IN");
    expect(speechLang("hinglish")).toBe("en-IN");
    expect(speechLang("ta")).toBe("ta-IN");
    expect(speechLang("zz")).toBe("en-IN");
    expect(speechLang(null)).toBe("en-IN");
  });
  it("joins spoken text onto typed text", () => {
    expect(joinTranscript("", "  2 days  in Jaipur ")).toBe("2 days in Jaipur");
    expect(joinTranscript("Airport to", "Indiranagar")).toBe("Airport to Indiranagar");
    expect(joinTranscript("keep this ", "")).toBe("keep this ");
  });
  it("drops only phrases the engine marks as very unlikely", () => {
    expect(acceptPhrase("goa trip", 0.92)).toBe(true);
    expect(acceptPhrase("goa trip", 0)).toBe(true);
    expect(acceptPhrase("uh", 0.1)).toBe(false);
    expect(acceptPhrase("   ", 0.9)).toBe(false);
  });
  it("has messages for common errors and stays quiet on abort", () => {
    expect(voiceErrorMessage("not-allowed")).toMatch(/blocked/);
    expect(voiceErrorMessage("aborted")).toBe("");
  });
});

/** Feed a sequence of [ms, rms] samples. */
function run(samples: Array<[number, number]>) {
  let s: VadState = vadStart(0);
  const out = [];
  for (const [t, rms] of samples) {
    const r = vadStep(s, rms, t);
    s = r.state;
    out.push(r);
  }
  return out;
}

describe("voice activity detector", () => {
  const noise = (from: number, to: number, rms = 0.02) => Array.from({ length: (to - from) / 50 }, (_, i) => [from + i * 50, rms] as [number, number]);

  it("ignores steady background noise and gives up if nobody speaks", () => {
    const r = run(noise(0, 8500, 0.03));
    expect(r.some((x) => x.speaking)).toBe(false);
    expect(r.at(-1)!.stop).toBe("no-speech");
  });
  it("hears speech above the learned background, then stops after a pause", () => {
    const r = run([...noise(0, 500, 0.02), ...noise(500, 1500, 0.15), ...noise(1500, 3500, 0.02)]);
    expect(r.slice(10, 30).every((x) => x.speaking)).toBe(true);
    const stopAt = r.findIndex((x) => x.stop === "silence");
    expect(stopAt).toBeGreaterThan(0);
    // Stops roughly 1.8 s after the last word (at ~1500 ms), not before.
    expect(r[stopAt].state.lastVoiceAt).toBeLessThan(1500);
    expect(stopAt * 50).toBeGreaterThanOrEqual(3250);
  });
  it("does not stop between words in a short pause", () => {
    const r = run([...noise(0, 500, 0.02), ...noise(500, 1000, 0.15), ...noise(1000, 2000, 0.02), ...noise(2000, 2600, 0.15)]);
    expect(r.some((x) => x.stop)).toBe(false);
  });
  it("learns a steady new background (a fan switching on) instead of treating it as speech forever", () => {
    const r = run([...noise(0, 500, 0.005), ...noise(500, 15000, 0.05)]);
    expect(r.at(-1)!.speaking).toBe(false);
  });
  it("gives the same answer at 60 fps as at 20 fps", () => {
    const at = (step: number) => {
      let s: VadState = vadStart(0);
      let last;
      for (let t = 0; t <= 3000; t += step) {
        last = vadStep(s, t < 500 ? 0.02 : t < 1500 ? 0.15 : 0.02, t);
        s = last.state;
      }
      return last!.state.floor;
    };
    expect(at(16)).toBeCloseTo(at(50), 2);
  });
});
