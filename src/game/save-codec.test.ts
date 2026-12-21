import { describe, expect, it } from "vitest";
import { decodeSave, encodeSave } from "./save-codec";
import type { RunSave } from "./Scorecard";

describe("save codec", () => {
  it("round-trips Maps and Sets", () => {
    const save = {
      day: 2,
      run: {
        offers: new Map([["a", { id: "a" }]]),
        delivered: new Set(["m1", "m2"]),
        inbox: [],
      },
      stats: { day: 2, days: [] },
      discovery: { rooms: ["r1"] },
    } as unknown as RunSave;
    const back = decodeSave(encodeSave(save));
    expect(back?.day).toBe(2);
    expect(back?.run?.offers).toEqual(new Map([["a", { id: "a" }]]));
    expect(back?.run?.delivered).toEqual(new Set(["m1", "m2"]));
  });

  it("rejects text that is not a save", () => {
    expect(decodeSave("nope")).toBeUndefined();
    expect(decodeSave("{}")).toBeUndefined();
  });
});
