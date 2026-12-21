import { describe, expect, it } from "vitest";
import { dayLengthFor } from "./day-length";

describe("day length", () => {
  it("uses the setting", () => {
    expect(dayLengthFor(12)).toBe(12);
  });
  it("falls back to a default when the setting is missing", () => {
    expect(dayLengthFor(undefined)).toBe(6);
  });
});
