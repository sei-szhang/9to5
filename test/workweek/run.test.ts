import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadScenario, WorkWeekRun, type ScenarioFiles } from "../../src/workweek";

const DIR = "content/work-week-demo/";
let cached: ScenarioFiles | undefined;
/** Loads the example once (the full load and reachability check is slow on CI); runs only read it. */
function files(): ScenarioFiles {
  if (cached) return cached;
  const r = loadScenario(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "setup.json",
    {
      finishes: "building-finishes.json",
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
    const reply = run.answerPrompt("devon-at-office", "move-fast");
    expect(reply?.line?.text).toBeTruthy();
    expect(run.reputation).toBe(before + 8);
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
    expect(run.badge("mira-at-office")).toBe("ambient");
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
    const solution = f.puzzleBanks[0]?.puzzles.find((p) => p.id === "sudoku-a")?.solution ?? [];
    const wrong = solution.map((row, r) => (r === 0 ? [...row].reverse() : row));
    run.setBoard("mon-puzzle", wrong);
    expect(run.attempts.get("mon-puzzle")?.sudoku?.board).toEqual(wrong);
    expect(run.submitSudoku("mon-puzzle")).toBe("failed");
    expect(run.attempts.get("mon-puzzle")?.outcome).toBe("failed");
    run.advance(MON, 690);
    const b = run.accept("mon-puzzle-two");
    expect(b?.sudoku?.puzzleId).toBe("sudoku-b");
    const solB = f.puzzleBanks[0]?.puzzles.find((p) => p.id === "sudoku-b")?.solution ?? [];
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
