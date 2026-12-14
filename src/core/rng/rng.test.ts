import { describe, expect, it } from "vitest";
import { Rng, seedFromString } from "./index";

describe("Rng (NFR-DET-01, FR-MOV-04)", () => {
  it("is reproducible for a seed and differs across seeds", () => {
    const a = new Rng(42);
    const b = new Rng(42);
    const seqA = Array.from({ length: 5 }, () => a.next());
    expect(seqA).toEqual(Array.from({ length: 5 }, () => b.next()));
    expect(new Rng(43).next()).not.toBe(seqA[0]);
    expect(seqA.every((v) => v >= 0 && v < 1)).toBe(true);
  });

  it("restores from saved state (SaveGame rngState)", () => {
    const rng = new Rng(7);
    rng.next();
    const copy = Rng.fromState(rng.getState());
    expect(copy.next()).toBe(rng.next());
    expect(Rng.fromState([]).getState()).toEqual([0]);
  });

  it("produces integers in range, picks, weighted picks and shuffles", () => {
    const rng = new Rng(1);
    for (let i = 0; i < 200; i += 1) {
      const v = rng.int(3, 5);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(5);
    }
    expect(() => {
      rng.int(5, 3);
    }).toThrow(RangeError);
    expect(rng.pick<string>([])).toBeUndefined();
    const picked = rng.pick(["a", "b"]);
    expect(["a", "b"]).toContain(picked);
    expect(rng.weighted(["x", "y"], (v) => (v === "y" ? 1 : 0))).toBe("y");
    expect(rng.weighted(["x"], () => 0)).toBeUndefined();
    const shuffled = rng.shuffle([1, 2, 3, 4, 5]);
    expect([...shuffled].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it("hashes strings to stable seeds", () => {
    expect(seedFromString("demo")).toBe(seedFromString("demo"));
    expect(seedFromString("demo")).not.toBe(seedFromString("demo2"));
  });
});
