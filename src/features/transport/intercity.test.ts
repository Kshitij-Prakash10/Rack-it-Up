import { describe, expect, it } from "vitest";
import { intercityDestinations, intercityOptions } from "./intercity";

describe("intercity operator directory", () => {
  it("provides distinct rail and coach options, with station codes in journey order", () => {
    const forward = intercityOptions("bengaluru", "mysuru");
    expect(forward.map((option) => option.mode)).toEqual(["train", "bus"]);
    expect(forward[0].stations).toEqual(["SBC", "MYS"]);
    expect(intercityOptions("mysuru", "bengaluru")[0].stations).toEqual(["MYS", "SBC"]);
  });

  it("returns different operators for different routes", () => {
    expect(intercityOptions("mumbai", "pune").map((option) => option.id)).toEqual(["rail", "msrtc"]);
    expect(intercityOptions("chennai", "puducherry").map((option) => option.id)).toEqual(["tnstc"]);
  });

  it("leaves unlisted and same-city trips without intercity options", () => {
    expect(intercityOptions("mumbai", "leh")).toEqual([]);
    expect(intercityOptions("mumbai", "mumbai")).toEqual([]);
    expect(intercityDestinations("mumbai")).toEqual(["pune"]);
    expect(intercityDestinations("leh")).toEqual([]);
  });
});
