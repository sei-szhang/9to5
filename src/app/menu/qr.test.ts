import { describe, expect, it } from "vitest";
import { GITHUB_URL, qrModules, qrPath } from "./qr";

describe("QR code of the GitHub page (human feedback 20)", () => {
  it("makes a square code with the three finder patterns", () => {
    const m = qrModules(GITHUB_URL);
    expect(m.length).toBeGreaterThanOrEqual(25);
    expect(m.every((row) => row.length === m.length)).toBe(true);
    const n = m.length;
    for (const [r, c] of [
      [0, 0],
      [0, n - 7],
      [n - 7, 0],
    ] as const) {
      expect(m[r]?.slice(c, c + 7)).toEqual([true, true, true, true, true, true, true]);
    }
  });

  it("draws every dark module in the path", () => {
    const m = [
      [true, true, false],
      [false, true, false],
    ];
    expect(qrPath(m, 1)).toBe("M1 1h2v1h-2zM2 2h1v1h-1z");
  });
});
