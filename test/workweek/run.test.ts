import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  basePp,
  loadPackage,
  WorkWeekRun,
  type ScenarioFiles,
  type SudokuPuzzle,
} from "../../src/workweek";

const DIR = "content/preset/full-scenario-test/";
let cached: ScenarioFiles | undefined;
/** Loads the example once (the full load and reachability check is slow on CI); runs only read it. */
function files(): ScenarioFiles {
  if (cached) return cached;
  const r = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "full-scenario-test.scnr",
    {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
  if (!r.scenario) throw new Error("fixture");
  cached = r.scenario.files;
  return cached;
}
const MON = 0;

describe("Work Week 1.1 run", () => {
  it("delivers Monday 09:00 mail with three offers, and 11:30 mail once", () => {
    const run = new WorkWeekRun(files(), 7);
    const first = run.advance(MON, 540);
    expect(first.map((m) => m.subject)).toEqual(["Welcome to the office"]);
    expect(first[0]?.offerIds).toEqual(["mon-talk", "mon-trivia", "mon-puzzle"]);
    expect(run.advance(MON, 600)).toEqual([]);
    const late = run.advance(MON, 690);
    expect(late.map((m) => m.id)).toEqual(["mon-puzzle-mail"]);
    expect(run.advance(MON, 700)).toEqual([]);
    expect(run.unread()).toBe(2);
  });

  it("accepts the talk task and confirms it with Devon, separately from his conversation", () => {
    const run = new WorkWeekRun(files(), 7);
    run.advance(MON, 540);
    expect(run.accept("mon-talk")?.status).toBe("active");
    const devon = run.view("devon-at-office");
    expect(devon?.badge).toBe("conversation");
    expect(devon?.talkTasks.map((a) => a.id)).toEqual(["mon-talk"]);
    expect(run.confirmTalk("mon-talk")).toBe(true);
    expect(run.attempts.get("mon-talk")?.status).toBe("completed");
    expect(run.badge("devon-at-office")).toBe("conversation");
    const prompt = run.view("devon-at-office")?.prompt;
    expect(prompt?.personalityId).toBe("delivery-focused");
    const before = run.reputation;
    const reply = run.answerPrompt("devon-at-office", "steady");
    expect(reply?.line?.text).toBeTruthy();
    expect(reply?.delta).toBe(reply?.won ? 5 : -4);
    expect(run.reputation).toBe(before + (reply?.delta ?? 0));
    expect(run.badge("devon-at-office")).toBe("ambient");
    expect(run.nextAmbient("devon-at-office")?.text).toBeTruthy();
  });

  it("shows Mira's task offer badge and accepts from her", () => {
    const run = new WorkWeekRun(files(), 7);
    run.advance(MON, 540);
    expect(run.badge("mira-at-office")).toBe("task");
    const offer = run.view("mira-at-office")?.offer;
    expect(offer?.task.id).toBe("planning-check");
    expect(run.accept(offer?.id ?? "")?.trivia?.questions.length).toBe(1);
    // With the task taken, their meeting invitation shows next.
    expect(run.badge("mira-at-office")).toBe("meeting");
  });

  it("answers a five-choice question and completes the quiz", () => {
    const run = new WorkWeekRun(files(), 7);
    run.advance(MON, 540);
    const a = run.accept("mon-trivia");
    const q = a?.trivia?.questions[0];
    expect(q?.choices.length).toBe(5);
    expect(run.answer("mon-trivia", q?.id ?? "", "b")).toBe(false);
    expect(run.attempts.get("mon-trivia")).toMatchObject({ status: "completed", quality: 0 });
  });

  it("plays two different Sudoku levels: failed, reopened with entries, solved, abandoned", () => {
    const f = files();
    const run = new WorkWeekRun(f, 7);
    run.advance(MON, 540);
    const a = run.accept("mon-puzzle");
    expect(a?.sudoku?.puzzleId).toBe("sudoku-a");
    const levelA = f.puzzleBanks[0]?.puzzles.find((p) => p.id === "sudoku-a") as SudokuPuzzle;
    const solution = levelA.solution;
    const wrong = solution.map((row, r) => (r === 0 ? [...row].reverse() : row));
    run.setBoard("mon-puzzle", wrong);
    expect(run.attempts.get("mon-puzzle")?.sudoku?.board).toEqual(wrong);
    expect(run.submitSudoku("mon-puzzle")).toBe("failed");
    expect(run.attempts.get("mon-puzzle")?.outcome).toBe("failed");
    run.advance(MON, 690);
    const b = run.accept("mon-puzzle-two");
    expect(b?.sudoku?.puzzleId).toBe("sudoku-b");
    const levelB = f.puzzleBanks[0]?.puzzles.find((p) => p.id === "sudoku-b") as SudokuPuzzle;
    const solB = levelB.solution;
    run.setBoard("mon-puzzle-two", solB);
    expect(run.submitSudoku("mon-puzzle-two")).toBe("solved");
    // A third attempt abandoned without submitting.
    run.advance(1, 540);
    run.accept("tue-puzzle");
    run.abandon("tue-puzzle");
    expect(run.attempts.get("tue-puzzle")?.status).toBe("abandoned");
  });

  it("expires offers at their deadline and refuses acceptance at it", () => {
    const run = new WorkWeekRun(files(), 7);
    run.advance(MON, 540);
    run.advance(MON, 870);
    expect(run.offers.get("mon-trivia")?.status).toBe("expired");
    expect(run.accept("mon-trivia")).toBeUndefined();
  });

  it("draws the same puzzle for the same seed and offer", () => {
    const pick = (seed: number): string | undefined => {
      const run = new WorkWeekRun(files(), seed);
      run.advance(1, 540);
      return run.accept("tue-puzzle")?.sudoku?.puzzleId;
    };
    expect(pick(3)).toBe(pick(3));
  });

  it("scores PP from quality with halves rounded up, and full EP for any submitted result", () => {
    expect(basePp({ ppMin: 2, ppMax: 8 }, 0.5)).toBe(5);
    expect(basePp({ ppMin: 0, ppMax: 5 }, 0.5)).toBe(3);
    expect(basePp({ ppMin: -3, ppMax: 0 }, 0.5)).toBe(-1);
    expect(basePp({ ppMin: 1, ppMax: 9 }, 0)).toBe(1);
    const run = new WorkWeekRun(files(), 7);
    run.advance(MON, 540);
    const q = run.accept("mon-trivia")?.trivia?.questions[0];
    run.answer("mon-trivia", q?.id ?? "", "b");
    const reward = run.attempts.get("mon-trivia")?.offer.task.reward;
    expect(run.earnings).toEqual([
      { day: MON, ep: reward?.ep, pp: reward?.ppMin, source: "mon-trivia" },
    ]);
    expect(run.attempts.get("mon-trivia")?.completedAt).toBe(540);
  });

  it("earns a conversation's EP with no PP", () => {
    const run = new WorkWeekRun(files(), 7);
    run.advance(MON, 600);
    run.view("devon-at-office");
    run.answerPrompt("devon-at-office", "steady");
    expect(run.earnings).toHaveLength(1);
    expect(run.earnings[0]).toMatchObject({ day: MON, pp: 0, source: "talk:devon-at-office/0" });
    expect(run.ep).toBeGreaterThan(0);
    expect(run.pp).toBe(0);
  });

  it("restores a snapshot: later actions are undone and the snapshot stays reusable", () => {
    const run = new WorkWeekRun(files(), 7);
    run.advance(MON, 540);
    run.accept("mon-puzzle");
    run.advance(MON, 1020);
    const saved = run.snapshot();
    const reputation = run.reputation;
    run.advance(1, 540);
    run.accept("tue-puzzle");
    run.answerPrompt("devon-at-office", "steady");
    expect(run.inbox.length).toBeGreaterThan(saved.inbox.length);
    for (let i = 0; i < 2; i += 1) {
      run.restore(saved);
      expect(run.now).toBe(1020);
      expect(run.reputation).toBe(reputation);
      expect(run.inbox.length).toBe(saved.inbox.length);
      expect(run.attempts.has("tue-puzzle")).toBe(false);
      const a = run.attempts.get("mon-puzzle");
      expect(a?.status).toBe(saved.attempts.get("mon-puzzle")?.status);
      // The attempt and its offer stay one object, as before the snapshot.
      expect(a?.offer).toBe(run.offers.get("mon-puzzle"));
      // The next morning plays out again from the save.
      expect(run.advance(1, 540).length).toBeGreaterThan(0);
      expect(run.accept("tue-puzzle")?.status).toBe("active");
    }
  });
});

describe("AI message counter", () => {
  it("starts at zero and counts each LLM reply", () => {
    const run = new WorkWeekRun(files(), 7);
    expect(run.aiMessages).toBe(0);
    run.countAiMessage();
    run.countAiMessage();
    expect(run.aiMessages).toBe(2);
  });
});
