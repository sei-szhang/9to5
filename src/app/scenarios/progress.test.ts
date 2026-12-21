import { describe, expect, it } from "vitest";
import { MemoryStorage } from "../../platform/storage-memory";
import {
  emptyProgress,
  loadProgress,
  parseProgress,
  randomVariant,
  applyDayEnd,
  clearCheckpoint,
  recordDay,
  resetEp,
  resetPp,
  resetScores,
  saveProgress,
  updateProgress,
} from "./progress";

const AT = "2026-12-21T10:00:00.000Z";

describe("scenario progress", () => {
  it("keeps the best PP of each variant with its date and banks EP across variants", () => {
    let p = recordDay(emptyProgress(), { variant: "alice", pp: 10, epGain: 5, at: AT });
    p = recordDay(p, { variant: "alice", pp: 4, epGain: 2, at: "later" });
    p = recordDay(p, { variant: "bob", pp: 7, epGain: 1, at: "bob-day" });
    p = recordDay(p, { variant: "alice", pp: 12, epGain: 0, at: "best-day" });
    expect(p.best).toEqual({
      alice: { pp: 12, at: "best-day", day: 0 },
      bob: { pp: 7, at: "bob-day", day: 0 },
    });
    expect(p.ep).toBe(8);
  });

  it("remembers the furthest in-game day apart from the best PP", () => {
    let p = recordDay(emptyProgress(), { variant: "a", pp: 9, epGain: 0, at: "d1", day: 1 });
    p = recordDay(p, { variant: "a", pp: 2, epGain: 0, at: "d3", day: 3 });
    expect(p.best.a).toEqual({ pp: 9, at: "d1", day: 3 });
    p = recordDay(p, { variant: "a", pp: 1, epGain: 0, at: "d2", day: 2 });
    expect(p.best.a?.day).toBe(3);
  });

  it("resets EP and PP separately and drops the checkpoint", () => {
    const p = {
      ...recordDay(emptyProgress(), { variant: "a", pp: 3, epGain: 9, at: AT, day: 2 }),
      checkpoint: { variant: "a", seed: 1, day: 1, save: "x" },
    };
    expect(resetEp(p)).toMatchObject({ ep: 0, best: { a: { pp: 3 } } });
    expect(resetPp(p)).toMatchObject({ ep: 9, best: {} });
    expect(clearCheckpoint(p).checkpoint).toBeUndefined();
    expect(clearCheckpoint(p).ep).toBe(9);
  });

  it("ignores a negative EP gain and resets EP and PP", () => {
    const p = recordDay(emptyProgress(), { variant: "a", pp: 3, epGain: -4, at: AT });
    expect(p.ep).toBe(0);
    expect(resetScores(recordDay(p, { variant: "a", pp: 3, epGain: 9, at: AT }))).toMatchObject({
      ep: 0,
      best: {},
    });
  });

  it("survives a reload through storage and reads damaged text as empty", async () => {
    const storage = new MemoryStorage();
    await updateProgress(storage, "preset/x", (p) =>
      recordDay(p, { variant: "alice", pp: 9, epGain: 6, at: AT }),
    );
    const again = await loadProgress(storage, "preset/x");
    expect(again.ep).toBe(6);
    expect(again.best.alice).toEqual({ pp: 9, at: AT, day: 0 });
    expect(await loadProgress(storage, "preset/other")).toEqual(emptyProgress());
    expect(parseProgress("{nope")).toEqual(emptyProgress());
    expect(parseProgress('{"version":2}')).toEqual(emptyProgress());
    expect(await saveProgress(storage, "preset/x", emptyProgress())).toBe(true);
    expect((await loadProgress(storage, "preset/x")).ep).toBe(0);
  });

  it("picks a random variant from the list", () => {
    expect(randomVariant(["a", "b", "c"], () => 0.99)).toBe("c");
    expect(randomVariant([], () => 0.5)).toBeUndefined();
  });
});

describe("day end (round-3b 12)", () => {
  const save = { day: 1, run: undefined, stats: {}, discovery: undefined } as never;
  it("records the score and the next morning together, and drops the checkpoint after Friday", () => {
    const base = { variant: "a", seed: 3, pp: 6, epGain: 2, at: AT };
    let p = applyDayEnd(emptyProgress(), { ...base, day: 0, save });
    expect(p.best.a).toEqual({ pp: 6, at: AT, day: 1 });
    expect(p.checkpoint).toMatchObject({ variant: "a", seed: 3, day: 1 });
    p = applyDayEnd(p, { ...base, day: 4, pp: 9, save: undefined });
    expect(p.best.a).toEqual({ pp: 9, at: AT, day: 5 });
    expect(p.checkpoint).toBeUndefined();
    expect(p.ep).toBe(4);
  });
});
