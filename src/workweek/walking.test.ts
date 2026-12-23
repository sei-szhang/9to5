import { describe, expect, it } from "vitest";
import type { ColleagueWalk } from "./types";
import { departures, WALK_CONFIG } from "./walking";

const ROOMS = ["a", "b", "c"];
const at = (spaceId: string) => ({ floorId: "f1", spaceId });

describe("walker departures (SCR-110)", () => {
  it("leaves at the scheduled times in order, within the workday", () => {
    const walk: ColleagueWalk = {
      where: { type: "route", rooms: ROOMS },
      when: { type: "scheduled", times: ["14:00", "09:30", "11:15"] },
    };
    expect(departures(walk, at("home"), 7, "w", 0)).toEqual([
      { minute: 570, floorId: "f1", roomId: "a" },
      { minute: 675, floorId: "f1", roomId: "b" },
      { minute: 840, floorId: "f1", roomId: "c" },
    ]);
  });

  it("goes round a route again after its last room", () => {
    const walk: ColleagueWalk = {
      where: { type: "route", rooms: ["a", "b"] },
      when: { type: "random", everyMinutes: { min: 30, max: 30 } },
    };
    const d = departures(walk, at("home"), 7, "w", 2);
    expect(d.map((x) => x.minute).slice(0, 3)).toEqual([570, 600, 630]);
    expect(d.map((x) => x.roomId).slice(0, 4)).toEqual(["a", "b", "a", "b"]);
    expect(d.at(-1)?.minute).toBeLessThan(WALK_CONFIG.dayEnd);
  });

  it("waits a random time in range and never stays in the same room when there is a choice", () => {
    const walk: ColleagueWalk = {
      where: { type: "random", rooms: ROOMS },
      when: { type: "random", everyMinutes: { min: 10, max: 25 } },
    };
    const d = departures(walk, at("a"), 11, "w", 1);
    let prevMinute = WALK_CONFIG.dayStart;
    let prevRoom = "a";
    for (const x of d) {
      expect(x.minute - prevMinute).toBeGreaterThanOrEqual(10);
      expect(x.minute - prevMinute).toBeLessThanOrEqual(25);
      expect(x.roomId).not.toBe(prevRoom);
      expect(ROOMS).toContain(x.roomId);
      prevMinute = x.minute;
      prevRoom = x.roomId;
    }
  });

  it("is the same for the same seed, colleague and day, and differs across days", () => {
    const walk: ColleagueWalk = {
      where: { type: "random", rooms: ROOMS },
      when: { type: "random", everyMinutes: { min: 10, max: 60 } },
    };
    expect(departures(walk, at("a"), 3, "w", 0)).toEqual(departures(walk, at("a"), 3, "w", 0));
    expect(departures(walk, at("a"), 3, "w", 0)).not.toEqual(departures(walk, at("a"), 3, "w", 1));
  });

  it("keeps the floor of a room on another floor, and treats the same id there as another room", () => {
    const walk: ColleagueWalk = {
      where: { type: "random", rooms: ["a", { floorId: "f2", spaceId: "a" }] },
      when: { type: "random", everyMinutes: { min: 30, max: 30 } },
    };
    const d = departures(walk, at("a"), 7, "w", 0);
    expect(d.slice(0, 4).map((x) => x.floorId)).toEqual(["f2", "f1", "f2", "f1"]);
  });
});
