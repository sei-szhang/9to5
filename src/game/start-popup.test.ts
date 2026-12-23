import { describe, expect, it } from "vitest";
import { startPopupReady } from "./start-popup";

describe("when a start popup shows", () => {
  const nine = { day: 1, minute: 540 };

  it("waits for the office to be drawn", () => {
    expect(startPopupReady(false, undefined, undefined, undefined)).toBe(false);
    expect(startPopupReady(true, undefined, undefined, undefined)).toBe(true);
  });

  it("waits for a later or reloaded day to begin and fade in", () => {
    // Still the evening before, or the day that is being replaced.
    expect(startPopupReady(true, 1, { day: 0, minute: 1020 }, 0)).toBe(false);
    expect(startPopupReady(true, 1, { day: 1, minute: 1020 }, 0)).toBe(false);
    expect(startPopupReady(true, 1, nine, 0.4)).toBe(false);
    expect(startPopupReady(true, 1, nine, 0)).toBe(true);
  });
});
