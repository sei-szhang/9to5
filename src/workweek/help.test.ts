import { describe, expect, it } from "vitest";
import { Rng } from "../core";
import {
  boostedProbability,
  eliminationCount,
  pickEliminations,
  reputationHelpBoost,
} from "./help";

describe("help", () => {
  it("hides about half of the wrong answers and keeps one", () => {
    expect([0, 1, 2, 3, 4].map(eliminationCount)).toEqual([0, 0, 1, 2, 2]);
    const hidden = pickEliminations(["a", "b", "c", "d"], new Rng(3));
    expect(hidden).toHaveLength(2);
    expect(new Set(hidden).size).toBe(2);
  });
  it("boost hook raises a probability by a random 5 to 25 points, capped", () => {
    const b = reputationHelpBoost(new Rng(5));
    expect(b).toBeGreaterThanOrEqual(0.05);
    expect(b).toBeLessThanOrEqual(0.25);
    expect(boostedProbability(0.6, 0.1)).toBeCloseTo(0.7);
    expect(boostedProbability(0.9, 0.25)).toBe(0.95);
  });
});
