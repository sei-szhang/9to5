import { describe, expect, it } from "vitest";
import { STAND_M, standSpot } from "./stand-spot";

const anywhere = (): boolean => true;

describe("standSpot (SCR-1641)", () => {
  const person = { position: [5, 5], approach: [5, 5] } as const;

  it("stops short of a thing on the side the player comes from", () => {
    expect(standSpot([1, 5], person, 1.8, anywhere)).toEqual([5 - STAND_M, expect.closeTo(5)]);
  });

  it("keeps a stored approach point that stands in front", () => {
    const desk = { position: [5, 5], approach: [5, 6] } as const;
    expect(standSpot([1, 5], desk, 1.8, anywhere)).toEqual([5, 6]);
  });

  it("goes round to another side when the near one is taken", () => {
    const at = standSpot([1, 5], person, 1.8, (p) => p[0] > 5.1);
    expect(at?.[0]).toBeGreaterThan(5.1);
    expect(Math.hypot((at?.[0] ?? 0) - 5, (at?.[1] ?? 0) - 5)).toBeCloseTo(STAND_M);
  });

  it("gives up when nothing around it can be stood on", () => {
    expect(standSpot([1, 5], person, 1.8, () => false)).toBeUndefined();
  });
});
