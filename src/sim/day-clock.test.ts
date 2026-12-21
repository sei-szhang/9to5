import { describe, expect, it } from "vitest";
import { clockLabel, clockLabelSeconds as seconds, dayTime } from "./day-clock";

describe("9to5 clock (issue #29)", () => {
  it("starts at 9:00 AM on Monday at 0 %", () => {
    const t = dayTime(0, 6);
    expect([t.dayName, t.label, t.progress, t.ended]).toEqual(["Mon", "9:00 AM", 0, false]);
  });

  it("maps real seconds to game minutes by the day length (6 real min = 8 game h)", () => {
    const t = dayTime(90, 6);
    expect(t.label).toBe("11:00 AM");
    expect(t.progress).toBeCloseTo(0.25);
  });

  it("ends at 5:00 PM and clamps there", () => {
    expect(dayTime(360, 6)).toMatchObject({ label: "5:00 PM", progress: 1, ended: true });
    expect(dayTime(9999, 6).label).toBe("5:00 PM");
  });

  it("names weekdays and wraps after Friday", () => {
    expect(dayTime(0, 6, 4).dayName).toBe("Fri");
    expect(dayTime(0, 6, 5).dayName).toBe("Mon");
  });

  it("formats noon and minutes", () => {
    expect(clockLabel(12 * 60 + 5)).toBe("12:05 PM");
  });
});

describe("clock seconds", () => {
  it("counts game seconds inside the minute", () => {
    // Half a real minute of a 1-minute day = 4 game hours.
    expect(dayTime(30, 1).second).toBe(0);
    expect(dayTime(0.0625, 1).second).toBe(30); // 0.5 game minute
    expect(seconds(545, 9)).toBe("9:05:09 AM");
    expect(seconds(1020, 0)).toBe("5:00:00 PM");
  });
});
