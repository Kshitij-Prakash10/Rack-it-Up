import { describe, expect, it } from "vitest";
import { getAtlas } from "@/features/explore";
import { cluesFor } from "./Quiz";
import { sliceAtTop } from "./SpinWheel";
import { parseTab } from "./tabs";

describe("spin wheel", () => {
  it("maps rotation to the slice under the top pointer", () => {
    expect(sliceAtTop(0)).toBe(0);
    expect(sliceAtTop(15)).toBe(11); // turned a little clockwise: the last slice moves under the pointer
    expect(sliceAtTop(-15)).toBe(0);
    expect(sliceAtTop(-45)).toBe(1);
    expect(sliceAtTop(360 * 5 + 15)).toBe(11);
    expect(sliceAtTop(-360 * 3 - 45)).toBe(1);
  });
});

describe("quiz clues", () => {
  it("gives three clues for every state and never names the answer", () => {
    for (const s of getAtlas().states) {
      const clues = cluesFor(s);
      expect(clues).toHaveLength(3);
      const name = s.name.toLowerCase();
      for (const c of clues) {
        expect(c.text.length).toBeGreaterThan(0);
        expect(c.text.toLowerCase().includes(name), `${s.id}: ${c.text}`).toBe(false);
      }
    }
  });
});

describe("explore tabs", () => {
  it("falls back to the atlas for unknown tabs", () => {
    expect(parseTab("quiz")).toBe("quiz");
    expect(parseTab("nope")).toBe("atlas");
    expect(parseTab(undefined)).toBe("atlas");
  });
});
