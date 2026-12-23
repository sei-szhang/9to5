import { describe, expect, it } from "vitest";
import { glintAt } from "./collectibles";

describe("collectible sparkles", () => {
  it("twinkle once, then stay dark for about five seconds", () => {
    const lit = (t: number): boolean => [0, 1, 2, 3].some((i) => glintAt(t, i) > 0);
    expect([0.4, 1, 1.5, 7].every(lit)).toBe(true);
    expect([1.7, 3, 5, 6.5].some(lit)).toBe(false);
  });
});
