import { describe, expect, it } from "vitest";
import { placeNotices } from "./notices";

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
