import { describe, expect, it } from "vitest";
import { formatLength } from "./SoundTabs";

describe("a clip's length (SCR-1122)", () => {
  it.each([
    [0.08, "0.1 s"],
    [2.7, "2.7 s"],
    [59.96, "1:00"],
    [92.4, "1:32"],
  ])("writes %s seconds as %s", (seconds, text) => {
    expect(formatLength(seconds)).toBe(text);
  });
});
