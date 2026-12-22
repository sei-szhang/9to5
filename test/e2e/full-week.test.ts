import { describe, expect, it, vi } from "vitest";
import { runProgress, savedCheckpoint } from "../../src/app/play/run-progress";
import { loadProgress, saveProgress, emptyProgress } from "../../src/app/scenarios/progress";
import { Scorecard } from "../../src/game/Scorecard";
import type { ScoreRow } from "../../src/game/run-stats";
import { MemoryStorage } from "../../src/platform/storage-memory";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

vi.setConfig({ testTimeout: 60_000 });

const ID = "preset/full-scenario-test";
/** A run seed on which Alice's bold answer to Devon on Monday backfires (see Monday). */
const SEED = 7;
const [MON, TUE, WED, THU, FRI] = [0, 1, 2, 3, 4];
const FLOOR = "f1-floor";
const START_ROOM = "f1-office-west";

/** The scorecard's value of `row` on each weekday played so far. */
function row(rows: readonly ScoreRow[], id: string): ScoreRow {
  const found = rows.find((r) => r.id === id);
  if (!found) throw new Error(`No scorecard row ${id}`);
  return found;
}

/** The text of every button and heading the scorecard would show. */
function scorecardText(g: Playtest, day: number): string {
  const texts: string[] = [];
  const walk = (node: unknown): void => {
    if (typeof node === "string") texts.push(node);
    else if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === "object" && "props" in node)
      walk((node as { props: { children?: unknown } }).props.children);
  };
  const noop = (): void => undefined;
  walk(
    Scorecard({
      day,
      stats: g.stats,
      run: g.run,
      onNextDay: noop,
      onRestart: noop,
      onEndRun: noop,
    }),
  );
  return texts.join(" ");
}

/** A new morning: the next day at 9:00, back in Alice's start room. */
function startDay(g: Playtest, day: number): void {
  g.nextDay();
  expect(g.state()).toMatchObject({ day, minute: 540, floorId: FLOOR, roomId: START_ROOM });
  expect(g.canUseComputer()).toBe(true);
}

/** Runs to 17:00 and checks the recap and that the game holds there. */
function finishDay(g: Playtest, day: number): ScoreRow[] {
  g.endDay();
  expect(g.state()).toMatchObject({ day, minute: 17 * 60 });
  g.step(300);
  expect(g.state()).toMatchObject({ day, minute: 17 * 60 });
  const rows = g.scorecard();
  // Daily values up to today, blank afterwards, and a total that adds them up.
  for (const id of ["ep", "pp"]) {
    const r = row(rows, id);
    expect(r.values.slice(day + 1).every((v) => v === undefined)).toBe(true);
    expect(r.values.slice(0, day + 1).reduce<number>((s, v) => s + (v ?? 0), 0)).toBe(r.total);
  }
  expect(row(rows, "ep").total).toBe(g.run.ep);
  expect(row(rows, "pp").total).toBe(g.run.pp);
  return rows;
}

describe("Full Scenario Test, Monday to Friday as Alice (#101)", () => {
  it("plays the week: recaps, auto-saves, a reload, and Friday ends the run", async () => {
    const storage = new MemoryStorage();
    await saveProgress(storage, ID, { ...emptyProgress(), ep: 10 });
    const warnings: string[] = [];
    const warn = (text: string): void => {
      warnings.push(text);
    };
    const scenario = demoScenario("alice");
    let progress = runProgress(storage, warn, {
      id: ID,
      variant: "alice",
      seed: SEED,
      resume: undefined,
    });
    let g = new Playtest(scenario, { seed: SEED, progress });

    /** Checks what the day end stored. */
    const expectSaved = async (day: number): Promise<void> => {
      await progress.settled();
      const stored = await loadProgress(storage, ID);
      expect(stored.ep).toBe(10 + g.run.ep);
      expect(stored.best.alice?.day).toBe(day + 1);
      expect(stored.checkpoint).toMatchObject({ variant: "alice", seed: SEED, day: day + 1 });
    };

    // Monday: a talk task, a work talk that backfires, a social test and a quiz.
    expect(g.state()).toMatchObject({ day: MON, minute: 540, roomId: START_ROOM });
    expect(g.accept("mon-talk")?.status).toBe("active");
    expect(g.walkToCoworker("devon-at-office")).toBe(true);
    const talk = g.talkTo("devon-at-office");
    expect(g.run.confirmTalk("mon-talk")).toBe(true);
    const bold = talk?.prompt?.choices.find((c) => c.id === "bold");
    expect(g.run.answerPrompt("devon-at-office", bold?.id ?? "")?.won).toBe(false);
    expect(g.run.reputation).toBeLessThanOrEqual(45); // opens Mira's fetch offer on Tuesday
    expect(g.run.socialQuestion("devon-at-office")).toBeDefined();
    expect(g.run.testSocial("devon-at-office", 0)?.source).toBe("test");
    expect(g.walkToCoworker("mira-at-office")).toBe(true);
    g.answerTrivia(g.accept(g.talkTo("mira-at-office")?.offer?.id ?? "")?.id ?? "");
    const monday = finishDay(g, MON);
    expect(row(monday, "completed").values[MON]).toBe(2);
    expect(row(monday, "people").values[MON]).toBe(2);
    expect(row(monday, "reputation").values[MON]).toBe(g.run.reputation);
    expect(scorecardText(g, MON)).toContain("Start  Tuesday");
    await expectSaved(MON);

    // Tuesday: the fetch task, and one AI reply.
    startDay(g, TUE);
    expect(g.walkToCoworker("mira-at-office")).toBe(true);
    const offer = g.talkTo("mira-at-office")?.offer;
    expect(offer?.task.id).toBe("deliver-notebook");
    const fetch = g.accept(offer?.id ?? "")?.id ?? "";
    expect(g.walkToPickup("break-shelf")).toBe(true);
    expect(g.pickUp("break-shelf")?.map((a) => a.id)).toEqual([fetch]);
    expect(g.walkToCoworker("mira-at-office")).toBe(true);
    expect(g.run.turnIn("mira-at-office").map((a) => a.id)).toEqual([fetch]);
    g.aiReply();
    const tuesday = finishDay(g, TUE);
    expect(row(tuesday, "completed").values.slice(0, 2)).toEqual([2, 1]);
    expect(row(tuesday, "ai").values[TUE]).toBe(1);
    await expectSaved(TUE);

    // The page is reloaded: only storage is left. "Continue from Wednesday morning".
    const before = g;
    const saved = await savedCheckpoint(storage, ID, "alice");
    expect(saved?.seed).toBe(SEED);
    expect(saved?.save.day).toBe(WED);
    if (!saved) return;
    progress = runProgress(storage, warn, {
      id: ID,
      variant: "alice",
      seed: saved.seed,
      resume: saved.save,
    });
    g = new Playtest(scenario, { seed: saved.seed, progress });
    g.resume(saved.save);
    expect(g.state()).toMatchObject({ day: WED, minute: 540, roomId: START_ROOM });
    expect(g.run.ep).toBe(before.run.ep);
    expect(g.run.pp).toBe(before.run.pp);
    expect(g.run.reputation).toBe(before.run.reputation);
    expect(g.run.social).toEqual(before.run.social);
    expect(g.run.aiMessages).toBe(1);
    expect(g.tasks("completed").map((a) => a.id)).toEqual(
      before.tasks("completed").map((a) => a.id),
    );
    expect(g.discovered(FLOOR, "f1-kitchen")).toBe(true);
    expect(g.scorecard().find((r) => r.id === "ai")?.values[TUE]).toBe(1);

    // Wednesday: a task from Devon.
    expect(g.walkToCoworker("devon-at-office")).toBe(true);
    g.answerTrivia(g.accept(g.talkTo("devon-at-office")?.offer?.id ?? "")?.id ?? "");
    const wednesday = finishDay(g, WED);
    expect(row(wednesday, "completed").values.slice(0, 3)).toEqual([2, 1, 1]);
    await expectSaved(WED);

    // Thursday: the weekly review meeting, three tasks and a Reputation question.
    startDay(g, THU);
    const meeting = g.run.meeting("thu-review");
    g.skipTo(THU, 10 * 60);
    expect(g.run.respondToInvitation("thu-review", true)).toBe(true);
    expect(g.walkToRoom(meeting?.floorId ?? "", meeting?.spaceId ?? "")).toBe(true);
    expect(g.joinMeeting()).toBe(true);
    do g.finishMeetingStep("thu-review");
    while (g.run.nextMeetingStep("thu-review"));
    g.leaveMeeting("thu-review");
    expect(g.run.meetingState("thu-review").attendance).toBe("attended");
    expect(g.state().minute).toBe(10 * 60 + 45);
    finishDay(g, THU);
    await expectSaved(THU);

    // Friday: the last puzzle, then the week is over.
    startDay(g, FRI);
    const puzzle = g.accept("fri-puzzle")?.id ?? "";
    expect(g.playSudoku(puzzle)).toBe("solved");
    const friday = finishDay(g, FRI);

    // The final recap: daily and total EP and PP, task outcomes and AI usage.
    expect(row(friday, "ep").values.every((v) => v !== undefined)).toBe(true);
    expect(row(friday, "pp").values.every((v) => v !== undefined)).toBe(true);
    expect(row(friday, "completed").total).toBe(g.tasks("completed").length);
    expect(row(friday, "accepted").total).toBe(g.run.attempts.size);
    expect(row(friday, "ai").total).toBe(1);
    const text = scorecardText(g, FRI);
    expect(text).toContain("Play the week again");
    expect(text).not.toContain("Start ");
    expect(() => {
      g.nextDay();
    }).toThrow("The week is over.");

    // High score and EP bank are up to date, and no checkpoint is left to continue from.
    await progress.settled();
    const stored = await loadProgress(storage, ID);
    expect(stored.ep).toBe(10 + g.run.ep);
    expect(stored.best.alice?.day).toBe(5);
    expect(stored.best.alice?.pp).toBeGreaterThanOrEqual(g.run.pp);
    expect(stored.checkpoint).toBeUndefined();
    expect(warnings).toEqual([]);
  });
});
