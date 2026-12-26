import { describe, expect, it } from "vitest";
import type { FpsCap } from "../../core";
import { FrameCap } from "./frame-cap";

/** Frames drawn in one second on a screen refreshing every `refreshMs`. */
function drawnPerSecond(mode: FpsCap, refreshMs: number): number {
  const cap = new FrameCap();
  cap.set(mode);
  let drawn = 0;
  for (let now = 1000; now < 2000 - 1e-6; now += refreshMs) if (cap.due(now)) drawn += 1;
  return drawn;
}

/** Feeds `ms` worth of frames that come round every `gapMs`; returns the time reached. */
function run(cap: FrameCap, from: number, ms: number, gapMs: number, costMs: number): number {
  let now = from;
  for (; now < from + ms; now += gapMs) cap.drawn(now, costMs);
  return now;
}

describe("frame rate limit", () => {
  it("draws every refresh when off", () => {
    expect(drawnPerSecond("off", 1000 / 120)).toBe(120);
  });

  it("holds 60 and 30 on faster screens", () => {
    expect(drawnPerSecond("60", 1000 / 120)).toBe(60);
    expect(drawnPerSecond("60", 1000 / 90)).toBeLessThanOrEqual(61);
    expect(drawnPerSecond("60", 1000 / 90)).toBeGreaterThanOrEqual(55);
    expect(drawnPerSecond("30", 1000 / 60)).toBe(30);
  });

  it("drops to 30 on auto while frames come late, and lifts the limit once drawing is light", () => {
    const cap = new FrameCap();
    cap.set("auto");
    let now = run(cap, 0, 4000, 16.7, 4);
    expect(cap.limit()).toBeUndefined();
    now = run(cap, now, 8000, 40, 20);
    expect(cap.limit()).toBe(30);
    now = run(cap, now, 5000, 33.3, 20);
    expect(cap.limit()).toBe(30);
    run(cap, now, 11_000, 33.3, 4);
    expect(cap.limit()).toBeUndefined();
  });
});
