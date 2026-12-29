import { describe, expect, it } from "vitest";
import type { Meter } from "../workweek";
import { meterText } from "./ObjectiveBar";

const meter: Meter = {
  label: "Vibe",
  value: 0,
  target: -20,
  min: -100,
  max: 100,
  atMost: true,
  standing: true,
};

describe("objective text (SCR-2493)", () => {
  it("says only the bound of a standing goal and of a limit", () => {
    expect(meterText(meter, "0", false)).toBe("≤ -20");
    expect(meterText({ ...meter, atMost: false, target: 30 }, "5", true)).toBe("≥ 30");
  });

  it("counts during a run and says the bound before one", () => {
    const count = { ...meter, atMost: false, standing: false, target: 3 };
    expect(meterText(count, "1", false)).toBe("1 / 3");
    expect(meterText(count, "0", true)).toBe("≥ 3");
    expect(meterText({ ...count, yesNo: true, target: 1 }, "0", true)).toBe("");
  });
});
