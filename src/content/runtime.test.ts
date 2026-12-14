import { describe, expect, it } from "vitest";
import { Rng } from "../core";
import { NodeCodeRunner } from "../../test/fakes";
import { samplePack } from "../../test/helpers/packs";
import {
  evaluateCondition,
  isWorkday,
  isWorkdayTime,
  loadPackText,
  matchesRoomSelector,
  parseClock,
  selectRoom,
  toStoredPack,
  type Condition,
  type ConditionState,
  type RoomCandidate,
} from "./index";

const state: ConditionState = {
  flags: new Set(["met-dana"]),
  day: 3,
  minuteOfDay: 13 * 60 + 30,
  meters: { thirst: 40, hunger: 70, bladder: 20, happiness: 90 },
  ep: 25,
  skills: new Set(["sk-brisk-walker"]),
  items: new Map([
    ["it-coffee", 1],
    ["it-snack", 0],
  ]),
  talkingPoints: new Set(["tp-why-tests"]),
  questState: (id) => (id === "q-a" ? "active" : "notStarted"),
  trainingState: (id) => (id === "tr-security" ? "passed" : "notTaken"),
};

describe("evaluateCondition (doc 13 §3)", () => {
  const cases: [Condition, boolean][] = [
    [{ flag: "met-dana" }, true],
    [{ flag: "other" }, false],
    [{ quest: "q-a", state: "active" }, true],
    [{ quest: "q-b", state: "active" }, false],
    [{ training: "tr-security", state: "passed" }, true],
    [{ dayAtLeast: 3 }, true],
    [{ dayAtLeast: 4 }, false],
    [{ dayAtMost: 2 }, false],
    [{ timeAfter: "13:30" }, true],
    [{ timeBefore: "13:30" }, false],
    [{ meterBelow: { meter: "bladder", value: 25 } }, true],
    [{ meterAbove: { meter: "thirst", value: 50 } }, false],
    [{ epAtLeast: 25 }, true],
    [{ skill: "sk-brisk-walker" }, true],
    [{ item: "it-coffee" }, true],
    [{ item: "it-snack" }, false],
    [{ talkingPoint: "tp-why-tests" }, true],
    [{ all: [{ flag: "met-dana" }, { dayAtLeast: 3 }] }, true],
    [{ any: [{ flag: "x" }, { dayAtMost: 1 }] }, false],
    [{ not: { flag: "x" } }, true],
    [{ all: [] }, true],
    [{ any: [] }, false],
  ];
  it.each(cases)("%j → %s", (condition, expected) => {
    expect(evaluateCondition(condition, state)).toBe(expected);
  });
});

describe("time helpers", () => {
  it("parses clock times and checks workday bounds", () => {
    expect(parseClock("09:05")).toBe(545);
    expect(parseClock("24:00")).toBeUndefined();
    expect(parseClock("9:05")).toBeUndefined();
    expect(isWorkdayTime("17:00")).toBe(true);
    expect(isWorkdayTime("17:01")).toBe(false);
    expect(isWorkdayTime("08:59")).toBe(false);
    expect(isWorkday(5)).toBe(true);
    expect(isWorkday(0)).toBe(false);
    expect(isWorkday(2.5)).toBe(false);
  });
});

describe("room selectors (doc 13 §7)", () => {
  const room = (id: string, extra: Partial<RoomCandidate> = {}): RoomCandidate => ({
    id,
    type: "conference",
    bookable: true,
    restricted: false,
    areaM2: 20,
    markers: [],
    distanceM: 10,
    ...extra,
  });
  const rooms = [
    room("r-b", { distanceM: 30 }),
    room("r-a", { distanceM: 5 }),
    room("r-c", { distanceM: 12, markers: ["trainingRoom"] }),
    room("r-x", { restricted: true }),
    room("r-y", { distanceM: Infinity }),
    room("r-o", { type: "office", bookable: false, areaM2: 9 }),
  ];

  it("matches every constraint and never restricted or unreachable rooms", () => {
    expect(matchesRoomSelector({ roomType: ["conference"], bookable: true, minAreaM2: 15 }, rooms[0]!)).toBe(true);
    expect(matchesRoomSelector({ roomType: ["office"] }, rooms[0]!)).toBe(false);
    expect(matchesRoomSelector({ bookable: false }, rooms[0]!)).toBe(false);
    expect(matchesRoomSelector({ minAreaM2: 15 }, rooms[5]!)).toBe(false);
    expect(matchesRoomSelector({ marker: "trainingRoom" }, rooms[2]!)).toBe(true);
    expect(matchesRoomSelector({ marker: "trainingRoom" }, rooms[0]!)).toBe(false);
    expect(matchesRoomSelector({}, rooms[3]!)).toBe(false);
    expect(matchesRoomSelector({}, rooms[4]!)).toBe(false);
  });

  it("picks near, far and seeded-random rooms independent of input order", () => {
    const sel = { roomType: ["conference" as const] };
    expect(selectRoom({ ...sel, prefer: "near" }, rooms, new Rng(1))?.id).toBe("r-a");
    expect(selectRoom({ ...sel, prefer: "far" }, rooms, new Rng(1))?.id).toBe("r-b");
    const a = selectRoom(sel, rooms, new Rng(7))?.id;
    const b = selectRoom(sel, [...rooms].reverse(), new Rng(7))?.id;
    expect(a).toBe(b);
    expect(selectRoom({ roomType: ["kitchen"] }, rooms, new Rng(1))).toBeUndefined();
  });
});

describe("loadPackText (FR-CNT-02)", () => {
  it("validates pack text and wraps it for storage", async () => {
    const result = await loadPackText(JSON.stringify(samplePack()), { codeRunner: new NodeCodeRunner() });
    expect(result.errors).toEqual([]);
    const stored = toStoredPack(result, "2026-12-14T15:00:00.000Z");
    expect(stored).toMatchObject({ id: "sample-engineering", version: samplePack().version, title: samplePack().title });
  });

  it("rejects invalid JSON, oversize files and refuses to store invalid packs", async () => {
    const bad = await loadPackText("{nope");
    expect(bad.errors[0]?.message).toBe("The file is not valid JSON.");
    expect(() => toStoredPack(bad, "x")).toThrow();
    const big = await loadPackText(" ".repeat(60_000_001));
    expect(big.errors[0]?.message).toBe("The file is too large to import.");
  });
});
