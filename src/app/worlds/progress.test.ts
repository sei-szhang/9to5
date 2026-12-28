import { describe, expect, it } from "vitest";
import { MemoryStorage } from "../../platform/storage-memory";
import {
  emptyProgress,
  loadProgress,
  parseProgress,
  randomScenario,
  recordDay,
  resetEp,
  resetPp,
  resetScores,
  saveProgress,
  updateProgress,
  endingOn,
  isUnlocked,
  recordBeaten,
  recordEnding,
  settlePool,
} from "./progress";

const AT = "2026-12-21T10:00:00.000Z";

describe("world progress", () => {
  it("keeps the best PP of each scenario with its date and banks EP across scenarios", () => {
    let p = recordDay(emptyProgress(), { scenario: "alice", pp: 10, dayEp: 5, day: 1, at: AT });
    p = recordDay(p, { scenario: "alice", pp: 4, dayEp: 2, day: 1, at: "later" });
    p = recordDay(p, { scenario: "bob", pp: 7, dayEp: 1, day: 1, at: "bob-day" });
    p = recordDay(p, { scenario: "alice", pp: 12, dayEp: 0, day: 1, at: "best-day" });
    expect(p.best).toEqual({
      alice: { pp: 12, at: "best-day", day: 1 },
      bob: { pp: 7, at: "bob-day", day: 1 },
    });
    expect(p.ep).toBe(6);
  });

  it("keeps who scored the best PP, and reads saves without it", () => {
    const day = { scenario: "a", dayEp: 0, at: "t", day: 1 };
    let p = recordDay(emptyProgress(), { ...day, pp: 9, character: "Sam Lee" });
    p = recordDay(p, { ...day, pp: 3, character: "Alex Kim" });
    expect(parseProgress(JSON.stringify(p)).best.a?.character).toBe("Sam Lee");
    const old = parseProgress('{"version":1,"ep":0,"best":{"a":{"pp":4,"at":"t"}}}');
    expect(old.best.a).toEqual({ pp: 4, at: "t", day: 0 });
  });

  it("remembers the furthest in-game day apart from the best PP", () => {
    let p = recordDay(emptyProgress(), { scenario: "a", pp: 9, dayEp: 0, at: "d1", day: 1 });
    p = recordDay(p, { scenario: "a", pp: 2, dayEp: 0, at: "d3", day: 3 });
    expect(p.best.a).toEqual({ pp: 9, at: "d1", day: 3 });
    p = recordDay(p, { scenario: "a", pp: 1, dayEp: 0, at: "d2", day: 2 });
    expect(p.best.a?.day).toBe(3);
  });

  it("resets EP and PP separately", () => {
    const p = recordDay(emptyProgress(), { scenario: "a", pp: 3, dayEp: 9, at: AT, day: 2 });
    expect(resetEp(p)).toMatchObject({ ep: 0, best: { a: { pp: 3 } } });
    expect(resetPp(p)).toMatchObject({ ep: 9, best: {} });
  });

  it("banks only what a scenario's day earns above its best (SCR-311)", () => {
    const day = { scenario: "a", pp: 0, at: AT, day: 1 };
    let p = recordDay(emptyProgress(), { ...day, dayEp: 3 });
    p = recordDay(p, { ...day, dayEp: 3 });
    p = recordDay(p, { ...day, dayEp: 1 });
    expect(p.ep).toBe(3);
    p = recordDay(p, { ...day, dayEp: 5 });
    expect(p.ep).toBe(5);
    p = recordDay(p, { ...day, day: 2, dayEp: 4 });
    p = recordDay(p, { ...day, scenario: "b", dayEp: 2 });
    expect(p.ep).toBe(11);
    expect(parseProgress(JSON.stringify(p)).banked).toEqual({ a: { 1: 5, 2: 4 }, b: { 1: 2 } });
    expect(recordDay(resetPp(p), { ...day, dayEp: 5 }).ep).toBe(11);
    expect(recordDay(resetEp(p), { ...day, dayEp: 5 }).ep).toBe(5);
    expect(resetScores(p)).toEqual(emptyProgress());
  });

  it("remembers that the basic controls were shown", () => {
    const seen = parseProgress(JSON.stringify({ ...emptyProgress(), controlsSeen: true }));
    expect(seen.controlsSeen).toBe(true);
    expect(parseProgress(JSON.stringify(emptyProgress())).controlsSeen).toBeUndefined();
  });

  it("survives a reload through storage and reads damaged text as empty", async () => {
    const storage = new MemoryStorage();
    await updateProgress(storage, "preset/x", (p) =>
      recordDay(p, { scenario: "alice", pp: 9, dayEp: 6, day: 1, at: AT }),
    );
    const again = await loadProgress(storage, "preset/x");
    expect(again.ep).toBe(6);
    expect(again.best.alice).toEqual({ pp: 9, at: AT, day: 1 });
    expect(await loadProgress(storage, "preset/other")).toEqual(emptyProgress());
    expect(parseProgress("{nope")).toEqual(emptyProgress());
    expect(parseProgress('{"version":2}')).toEqual(emptyProgress());
    expect(await saveProgress(storage, "preset/x", emptyProgress())).toBe(true);
    expect((await loadProgress(storage, "preset/x")).ep).toBe(0);
  });

  it("picks a random scenario from the list", () => {
    expect(randomScenario(["a", "b", "c"], () => 0.99)).toBe("c");
    expect(randomScenario([], () => 0.5)).toBeUndefined();
  });
});

describe("endings and unlocking (SCR-1510, SCR-1511)", () => {
  it("pays only the difference for an ending that multiplies more", () => {
    let p = recordEnding(emptyProgress(), "a", 50);
    p = recordEnding(p, "a", 20);
    p = recordEnding(p, "a", 100);
    expect(p.ep).toBe(100);
    expect(endingOn(p, "a")).toBe(100);
  });

  it("keeps what was beaten in the file and forgets it on a score reset", () => {
    const p = recordBeaten(recordBeaten(emptyProgress(), "a"), "a");
    expect(parseProgress(JSON.stringify(p)).beaten).toEqual(["a"]);
    expect(isUnlocked(p, "a")).toBe(true);
    expect(isUnlocked(resetScores(p), "a")).toBe(false);
    expect(isUnlocked(emptyProgress(), undefined)).toBe(true);
  });
});

describe("a perk the game no longer has (SCR-2370)", () => {
  const perks = {
    format: "9to5-perks",
    version: 1,
    id: "p",
    enabled: true,
    perks: [{ id: "brisk-walk" }, { id: "insiders-map" }],
  } as const;
  const pool = (ep: number, owned: Record<string, number>, equipped: string[]) => ({
    ...emptyProgress(),
    ep,
    perks: { owned, equipped },
  });

  it("is disabled and unequipped, and the pool stays within the most the world holds", () => {
    const had = pool(0, { "brisk-walk": 25, "hold-the-door": 50 }, ["hold-the-door"]);
    // The price comes back, but the two perks left hold 50 EP, 25 of them already spent.
    expect(settlePool(had, perks)).toEqual(pool(25, { "brisk-walk": 25 }, []));
  });

  it("leaves nothing of a pool that held only that perk", () => {
    const next = settlePool(pool(10, { "hold-the-door": 50 }, ["hold-the-door"]), perks);
    expect(next.perks).toBeUndefined();
    expect(next.ep).toBe(50);
  });

  it("leaves an up to date pool, and a world without perks, untouched", () => {
    const fine = pool(5, { "brisk-walk": 25 }, ["brisk-walk"]);
    expect(settlePool(fine, perks)).toBe(fine);
    const old = pool(0, { "hold-the-door": 50 }, []);
    expect(settlePool(old, undefined)).toBe(old);
  });
});
