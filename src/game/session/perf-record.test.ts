import { describe, expect, it } from "vitest";
import { PerfTracker, mergePerf, parsePerf, type PerfRecord } from "./perf-record";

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
