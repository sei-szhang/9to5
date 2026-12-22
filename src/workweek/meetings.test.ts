import { describe, expect, it } from "vitest";
import { Rng } from "../core";
import { meetingStatus, selectCandidates } from "./meetings";
import type { MeetingCandidate } from "./types";

const cand = (id: string, start: string, end: string): MeetingCandidate => ({
  id,
  meetingId: "m",
  start,
  end,
  roomKey: "room",
});

describe("meeting selection (#102)", () => {
  const pool = [
    cand("a", "09:00", "10:00"),
    cand("b", "09:30", "10:30"),
    cand("c", "10:00", "11:00"),
    cand("d", "14:00", "14:45"),
    cand("e", "14:30", "15:30"),
  ];

  it("picks the declared count in time order, overlapping or not (SCR-291)", () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const picked = selectCandidates(pool, 3, new Rng(seed));
      expect(picked).toHaveLength(3);
      const starts = picked.map((c) => c.start);
      expect([...starts].sort()).toEqual(starts);
    }
    expect(selectCandidates(pool.slice(0, 2), 2, new Rng(1)).map((c) => c.id)).toEqual(["a", "b"]);
  });

  it("is the same for the same seed and varies across seeds", () => {
    const a = selectCandidates(pool, 2, new Rng(11)).map((c) => c.id);
    expect(selectCandidates(pool, 2, new Rng(11)).map((c) => c.id)).toEqual(a);
    const seen = new Set<string>();
    for (let seed = 1; seed <= 40; seed += 1)
      seen.add(
        selectCandidates(pool, 2, new Rng(seed))
          .map((c) => c.id)
          .join(","),
      );
    expect(seen.size).toBeGreaterThan(1);
  });

  it("does not depend on the authored order (sorted by id before the shuffle)", () => {
    const reversed = [...pool].reverse();
    for (let seed = 1; seed <= 10; seed += 1)
      expect(selectCandidates(reversed, 2, new Rng(seed))).toEqual(
        selectCandidates(pool, 2, new Rng(seed)),
      );
  });

  it("returns nothing for too large a count or a zero count", () => {
    expect(selectCandidates(pool.slice(0, 1), 2, new Rng(1))).toEqual([]);
    expect(selectCandidates(pool, 0, new Rng(1))).toEqual([]);
  });
});

describe("meeting status", () => {
  const m = { startAt: 14 * 60, endAt: 14 * 60 + 45 };
  it.each([
    [13 * 60 + 59, "not-started"],
    [14 * 60, "starting"],
    [14 * 60 + 14, "starting"],
    [14 * 60 + 15, "started"],
    [14 * 60 + 44, "started"],
    [14 * 60 + 45, "done"],
  ] as const)("at minute %i is %s", (now, status) => {
    expect(meetingStatus(m, now, 15)).toBe(status);
  });

  it("a meeting shorter than the starting window is starting until it ends", () => {
    const short = { startAt: 600, endAt: 610 };
    expect(meetingStatus(short, 609, 15)).toBe("starting");
    expect(meetingStatus(short, 610, 15)).toBe("done");
  });
});
