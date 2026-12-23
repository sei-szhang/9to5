import { describe, expect, it } from "vitest";
import { markPassed, mergeThoughts, REPUTATION_MARKS, SOCIAL_MARKS, strongest } from "./thoughts";

describe("thought marks (SCR-854)", () => {
  it("takes the last mark a move reaches or passes, either way", () => {
    expect(markPassed(REPUTATION_MARKS, 50, 80)).toBe(75);
    expect(markPassed(REPUTATION_MARKS, 30, 25)).toBe(25);
    expect(markPassed(REPUTATION_MARKS, 5, 0)).toBe(0);
    expect(markPassed(SOCIAL_MARKS, 0, -60)).toBe(-50);
    expect(markPassed(SOCIAL_MARKS, 95, 100)).toBe(100);
  });

  it("says nothing between marks, or when a value leaves one", () => {
    expect(markPassed(REPUTATION_MARKS, 41, 55)).toBeUndefined();
    expect(markPassed(REPUTATION_MARKS, 60, 61)).toBeUndefined();
    expect(markPassed(SOCIAL_MARKS, 10, 10)).toBeUndefined();
  });

  it("says the most extreme of several, and a character's own line first", () => {
    expect(
      strongest([
        { topic: "vibe", mark: 25 },
        { topic: "reputation", mark: 0 },
      ]),
    ).toEqual({ topic: "reputation", mark: 0 });
    const merged = mergeThoughts(
      { vibe: { "10": ["all"], "25": ["all"] } },
      { vibe: { "25": ["own"] } },
    );
    expect(merged.vibe).toEqual({ "10": ["all"], "25": ["own"] });
  });
});
