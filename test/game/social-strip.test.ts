import { describe, expect, it } from "vitest";
import { SLIDE_MS, slideAt, stopAt } from "../../src/game/SocialStrip";
import { SOCIAL_AXES, socialOdds } from "../../src/workweek";

describe("Social slider (SCR-1830)", () => {
  it("stops inside the color rolled", () => {
    const odds = socialOdds(["vibe"], "okay", 0);
    let start = 0;
    for (const a of SOCIAL_AXES) {
      for (const spot of [0, 0.5, 1]) {
        const x = stopAt(odds, a, spot);
        expect(x).toBeGreaterThan(start);
        expect(x).toBeLessThan(start + odds[a]);
      }
      start += odds[a];
    }
  });

  it("bounces between the ends, slows, and stops where told within two seconds", () => {
    expect(SLIDE_MS).toBeLessThanOrEqual(2000);
    const at = Array.from({ length: 101 }, (_, i) => slideAt(i / 100, 37));
    expect(at[0]).toBe(0);
    expect(at[100]).toBeCloseTo(37);
    expect(Math.min(...at)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...at)).toBeLessThanOrEqual(100);
    const turns = at.filter((x, i) => i > 0 && i < 100 && (x - at[i - 1]!) * (at[i + 1]! - x) < 0);
    expect(turns.length).toBeGreaterThanOrEqual(3);
    expect(Math.abs(at[100]! - at[99]!)).toBeLessThan(Math.abs(at[2]! - at[1]!));
  });
});
