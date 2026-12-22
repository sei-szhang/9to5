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

const overlap = (list: readonly MeetingCandidate[]): boolean =>
  list.some((a, i) => list.some((b, j) => i < j && a.start < b.end && b.start < a.end));

describe("meeting selection (#102)", () => {
  const pool = [
    cand("a", "09:00", "10:00"),
    cand("b", "09:30", "10:30"),
    cand("c", "10:00", "11:00"),
    cand("d", "14:00", "14:45"),
    cand("e", "14:30", "15:30"),
  ];

  it("picks the declared count with no overlaps, in time order", () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const picked = selectCandidates(pool, 3, new Rng(seed));
      expect(picked).toHaveLength(3);
      expect(overlap(picked)).toBe(false);
      const starts = picked.map((c) => c.start);
      expect([...starts].sort()).toEqual(starts);
    }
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

  it("backtracks when a greedy choice would block the count", () => {
    // Only a+c (back-to-back, allowed) gives two; b overlaps both.
    const tight = [
      cand("a", "09:00", "10:00"),
      cand("b", "09:30", "10:30"),
      cand("c", "10:00", "11:00"),
    ];
    for (let seed = 1; seed <= 20; seed += 1)
      expect(selectCandidates(tight, 2, new Rng(seed)).map((c) => c.id)).toEqual(["a", "c"]);
  });

  it("returns nothing for an impossible pool or a zero count", () => {
    expect(
      selectCandidates([cand("a", "09:00", "10:00"), cand("b", "09:30", "10:30")], 2, new Rng(1)),
    ).toEqual([]);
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
