import { describe, expect, it } from "vitest";
import { applyKey, directionFor, noKeys } from "./input";

describe("play input (doc 08 §3)", () => {
  it("tracks WASD and arrows; there is no walk/run key (always run)", () => {
    const keys = noKeys();
    expect(applyKey(keys, "KeyW", true)).toBe(true);
    expect(applyKey(keys, "ShiftLeft", true)).toBe(false);
    expect(applyKey(keys, "KeyE", true)).toBe(false);
    expect(keys).toMatchObject({ up: true, down: false });
    applyKey(keys, "ArrowUp", false);
    expect(keys.up).toBe(false);
  });

  it("turns held keys into a camera-relative unit direction", () => {
    const keys = noKeys();
    expect(directionFor(keys, 0)).toEqual([0, 0]);
    applyKey(keys, "KeyW", true);
    const w = directionFor(keys, 0);
    expect(w[0]).toBeCloseTo(0, 9);
    expect(w[1]).toBeCloseTo(-1, 9);
    applyKey(keys, "KeyS", true);
    expect(directionFor(keys, 0)).toEqual([0, 0]);
    applyKey(keys, "KeyS", false);
    applyKey(keys, "KeyD", true);
    expect(Math.hypot(...directionFor(keys, Math.PI / 4))).toBeCloseTo(1, 9);
  });
});
