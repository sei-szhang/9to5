import { describe, expect, it } from "vitest";
import { TEXT_SPEEDS } from "../../core";
import { WORD_MS, wordsOf } from "./reveal";

describe("interaction text", () => {
  it("splits a line into words that join back to it", () => {
    const line = "Morning, Alice. Got a minute?";
    expect(wordsOf(line)).toHaveLength(5);
    expect(wordsOf(line).join("")).toBe(line);
    expect(wordsOf("")).toEqual([]);
  });

  it("is slower at each slower speed, and whole at instant", () => {
    const waits = TEXT_SPEEDS.map((s) => WORD_MS[s]);
    expect(waits).toEqual([...waits].sort((a, b) => b - a));
    expect(WORD_MS.instant).toBe(0);
  });
});
