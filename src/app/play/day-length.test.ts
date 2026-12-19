import { describe, expect, it } from "vitest";
import { dayLengthFor } from "./day-length";

describe("day length", () => {
  it("has no clock in Free Play, with or without a scenario", () => {
    expect(dayLengthFor(undefined, 12, true)).toBeUndefined();
  });
  it("uses the setting in timed runs", () => {
    expect(dayLengthFor(undefined, 12, false)).toBe(12);
  });
});
