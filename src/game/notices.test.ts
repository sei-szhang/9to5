import { describe, expect, it } from "vitest";
import { placeBeside, placeNotices } from "./notices";

const box = (left: number, top: number, right: number, bottom: number) => ({
  left,
  top,
  right,
  bottom,
});

describe("placeNotices (SCR-1460)", () => {
  const desk = { width: 1280, height: 800 };
  const menu = box(16, 745, 79, 784);

  it("starts in the bottom right corner, level with the Menu button", () => {
    const clock = box(400, 744, 880, 784);
    expect(placeNotices(desk, menu, [clock], null, 150)).toEqual({
      right: 16,
      bottom: 16,
      width: 368,
    });
  });

  it("stands above the bottom row when the corner is too narrow, clear of the joystick", () => {
    const phone = { width: 390, height: 664 };
    const start = box(6, 634, 54, 658);
    const bars = [box(70, 635, 224, 658), box(6, 583, 288, 629)];
    const stick = box(6, 500, 118, 612);
    expect(placeNotices(phone, start, bars, stick, 120)).toEqual({
      right: 6,
      bottom: 87,
      width: 260,
    });
  });
});

describe("placeBeside (SCR-1596)", () => {
  const menu = box(6, 634, 54, 658);

  it("ends the clock one margin short of the notice at every phone width", () => {
    for (const width of [320, 375, 390, 430]) {
      const at = placeBeside({ width, height: 664 }, menu, 70, 100, 0.8);
      expect(at && 70 + at.clockWidth + 6 + at.width + at.right).toBeCloseTo(width);
    }
  });

  it("leaves the row to the clock when a notice would squeeze it", () => {
    expect(placeBeside({ width: 320, height: 568 }, menu, 70, 150, 1)).toBeUndefined();
  });
});
