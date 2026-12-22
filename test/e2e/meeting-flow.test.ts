import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { isSolved, loadPackage, type Scenario } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";

// Building the demo world is slow on a busy CI runner (issue #112): allow 30 s a test.
vi.setConfig({ testTimeout: 30_000 });

const MON = 0;
const DIR = "content/preset/test-meetings/";

function meetingsPreset(): Scenario {
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "test-meetings.scnr",
    {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
  if (!load.scenario) throw new Error(JSON.stringify(load.problems));
  return load.scenario;
}

/** A playthrough standing in the meeting room of `mon-sync` (9:10) at `minute`. */
function inRoom(minute: number): Playtest {
  const g = new Playtest(meetingsPreset(), { seed: 1 });
  const m = g.run.meeting("mon-sync");
  if (!m) throw new Error("no mon-sync");
  g.skipTo(MON, minute);
  expect(g.walkToRoom(m.floorId, m.spaceId)).toBe(true);
  return g;
}

/** Answers the current step of the meeting correctly. */
function finishStep(g: Playtest, id: string): void {
  const v = g.run.meetingView(id);
  if (!v) throw new Error("not in the meeting");
  if (v.step.kind === "prompt") {
    g.run.answerMeetingPrompt(id, v.step.prompt.choices[2]?.id ?? "");
    return;
  }
  const a = v.step.attempt;
  if (a.trivia) {
    for (const q of a.trivia.questions) g.run.answer(a.id, q.id, q.correctChoiceId);
    return;
  }
  const solution = g.scenario.files.puzzleBanks
    .flatMap((b) => b.puzzles)
    .find((p) => p.id === a.sudoku?.puzzleId)?.solution;
  if (!solution) throw new Error("no solution");
  g.run.setBoard(
    a.id,
    solution.map((r) => [...r]),
  );
  expect(isSolved(solution)).toBe(true);
  g.run.submitSudoku(a.id);
}

describe("Joining a meeting (round 3 items 28 and 29, #104, #105)", () => {
  it("offers to join when the meeting starts while the player is in the room", () => {
    const g = inRoom(9 * 60 + 2);
    expect(g.joinPrompt).toBeUndefined();
    g.skipTo(MON, 9 * 60 + 10);
    expect(g.joinPrompt).toBe("mon-sync");
    expect(g.notifications.map((n) => n.text).join(" ")).toContain("Morning sync is starting");
  });

  it("Not now puts the player outside the door, and walking back in asks again", () => {
    const g = inRoom(9 * 60 + 12);
    expect(g.joinPrompt).toBe("mon-sync");
    g.declineMeeting();
    const m = g.run.meeting("mon-sync");
    expect(g.roomId()).not.toBe(m?.spaceId);
    expect(g.joinPrompt).toBeUndefined();
    expect(g.walkToRoom(m?.floorId ?? "", m?.spaceId ?? "")).toBe(true);
    expect(g.joinPrompt).toBe("mon-sync");
  });

  it("nobody joins after the first 15 minutes", () => {
    const g = inRoom(9 * 60 + 25);
    expect(g.joinPrompt).toBeUndefined();
    expect(g.run.canJoin("mon-sync")).toBe(false);
    expect(g.run.joinMeeting("mon-sync")).toBe(false);
  });

  it("runs the chain to the end, then leaves the player outside at the meeting's end", () => {
    const g = inRoom(9 * 60 + 12);
    expect(g.joinMeeting()).toBe(true);
    const seen: string[] = [];
    for (;;) {
      const v = g.run.meetingView("mon-sync");
      if (!v) throw new Error("left the meeting early");
      seen.push(v.step.kind);
      expect(v.total).toBe(3);
      expect(g.run.nextMeetingStep("mon-sync")).toBe(false);
      finishStep(g, "mon-sync");
      if (!g.run.nextMeetingStep("mon-sync")) break;
    }
    expect(seen).toEqual(["task", "task", "prompt"]);
    const reputation = g.run.reputation;
    expect(reputation).not.toBe(50);
    g.leaveMeeting("mon-sync");
    expect(g.run.meetingState("mon-sync").attendance).toBe("attended");
    expect(g.run.ep).toBe(8);
    expect(g.run.pp).toBe(20);
    expect(g.roomId()).not.toBe(g.run.meeting("mon-sync")?.spaceId);
    expect(g.run.statusOf("mon-sync")).toBe("done");
    expect(g.state().minute).toBe(9 * 60 + 30);
    expect(g.run.canJoin("mon-sync")).toBe(false);
  });

  it("abandoning keeps the finished task's reward and the meeting cannot be rejoined", () => {
    const g = inRoom(9 * 60 + 12);
    expect(g.joinMeeting()).toBe(true);
    finishStep(g, "mon-sync");
    expect(g.run.nextMeetingStep("mon-sync")).toBe(true);
    g.leaveMeeting("mon-sync");
    expect(g.run.meetingState("mon-sync").attendance).toBe("abandoned");
    expect(g.run.ep).toBe(4);
    expect(g.tasks("abandoned")).toHaveLength(1);
    expect(g.state().minute).toBe(9 * 60 + 30);
    expect(g.run.meetingView("mon-sync")).toBeUndefined();
  });

  it("runs a minigame in the pop-up huddle", () => {
    const g = new Playtest(meetingsPreset(), { seed: 1 });
    const m = g.run.meeting("mon-huddle");
    if (!m) throw new Error("no huddle");
    g.skipTo(MON, 9 * 60 + 41);
    expect(g.teleportToMeeting(m.id)).toBeUndefined();
    expect(g.walkToRoom(m.floorId, m.spaceId)).toBe(true);
    expect(g.joinMeeting()).toBe(true);
    finishStep(g, m.id);
    expect(g.tasks("completed")[0]?.outcome).toBe("solved");
  });
});
