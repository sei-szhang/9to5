import { describe, expect, it } from "vitest";
import { fitText } from "./plaques";

describe("room signs (SCR-1691)", () => {
  it("wrap and shrink a long name instead of cutting it", () => {
    const measure = (t: string, size: number) => t.length * size * 0.55;
    expect(fitText("Kitchen", measure, 228, 60, 2)).toEqual({ size: 58, lines: ["Kitchen"] });
    const long = fitText("Small conference room", measure, 228, 60, 2);
    expect(long.lines).toHaveLength(2);
    expect(long.lines.join(" ")).toBe("Small conference room");
    expect(Math.max(...long.lines.map((l) => measure(l, long.size)))).toBeLessThanOrEqual(228);
  });
});
