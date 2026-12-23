import { describe, expect, it } from "vitest";
import { bubbleWidth, wrapLines } from "./speech";

const measure = (s: string): number => s.length * 10;

describe("text bubbles over heads", () => {
  it("are only as wide as their longest line needs", () => {
    expect(bubbleWidth(["hi"], measure)).toBe(48);
    expect(bubbleWidth(["hello there", "hi"], measure)).toBe(138);
  });

  it("wrap long text and never grow past the widest box", () => {
    const lines = wrapLines("word ".repeat(30).trim(), 272, measure);
    expect(lines.length).toBeGreaterThan(1);
    expect(bubbleWidth(lines, measure)).toBeLessThanOrEqual(320);
  });
});
