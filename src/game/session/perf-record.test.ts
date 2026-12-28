import { describe, expect, it } from "vitest";
import {
  PerfTracker,
  mergePerf,
  parsePerf,
  type PerfRecord,
  SlowWatch,
  SLOW_AGAIN_MS,
} from "./perf-record";

describe("performance record (SCR-2190)", () => {
  it("tallies frames by gap and leaves out pauses", () => {
    const got: PerfRecord[] = [];
    const tracker = new PerfTracker((r) => got.push(r));
    for (const now of [0, 16, 46, 90, 190, 5000, 5016]) tracker.drawn(now, "comic/high");
    tracker.flush();
    tracker.flush();
    expect(got).toEqual([{ "comic/high": { frames: 5, ms: 206, buckets: [2, 1, 1, 1] } }]);
  });

  it("hands over after a minute of play", () => {
    const got: PerfRecord[] = [];
    const tracker = new PerfTracker((r) => got.push(r));
    for (let i = 0; i <= 600; i += 1) tracker.drawn(i * 100, "lifelike/high");
    expect(got).toHaveLength(1);
    expect(got[0]?.["lifelike/high"]?.frames).toBe(600);
  });

  it("adds records up and drops what it cannot read", () => {
    const one = { "a/high": { frames: 1, ms: 16, buckets: [1, 0, 0, 0] } } as const;
    expect(mergePerf(one, one)["a/high"]?.frames).toBe(2);
    expect(parsePerf(JSON.stringify({ ...one, bad: { frames: "x" } }))).toEqual(one);
    expect(parsePerf("not json")).toEqual({});
    expect(parsePerf(undefined)).toEqual({});
  });
});

describe("slow frames (SCR-2323)", () => {
  /** Frames `gap` ms apart for `seconds`, from `from`; what the watch said, and the time after. */
  const run = (watch: SlowWatch, gap: number, seconds: number, from = 0) => {
    const said: number[] = [];
    let now = from;
    for (; now < from + seconds * 1000; now += gap) {
      const fps = watch.drawn(now);
      if (fps !== undefined) said.push(Math.round(fps));
    }
    return { said, now };
  };

  it("says once that the frames stayed slow, and not again for a while", () => {
    const memory = { toldAt: undefined };
    const first = run(new SlowWatch(memory), 100, 60);
    expect(first.said).toEqual([10]);
    // Another run soon after keeps quiet.
    expect(run(new SlowWatch(memory), 100, 60, first.now).said).toEqual([]);
    expect(run(new SlowWatch(memory), 100, 60, first.now + SLOW_AGAIN_MS).said).toEqual([10]);
  });

  it("says nothing of smooth play, of a capped 30 or of long stalls", () => {
    for (const gap of [16, 33, 5000])
      expect(run(new SlowWatch({ toldAt: undefined }), gap, 120).said).toEqual([]);
  });
});
