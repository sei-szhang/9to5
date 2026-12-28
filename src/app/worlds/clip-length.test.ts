import { describe, expect, it } from "vitest";
import { formatClock, formatLength } from "./AudioPlayer";

describe("a clip's length (SCR-1122)", () => {
  it.each([
    [0.08, "0.1"],
    [2.7, "2.7"],
    [92.4, "92.4"],
  ])("writes %s seconds as %s", (seconds, text) => {
    expect(formatLength(seconds)).toBe(text);
  });

  it.each([
    [0, "0:00"],
    [9.9, "0:09"],
    [92.4, "1:32"],
    [Number.NaN, "0:00"],
  ])("writes the player's time %s as %s", (seconds, text) => {
    expect(formatClock(seconds)).toBe(text);
  });
});
