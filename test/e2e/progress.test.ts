import { describe, expect, it, vi } from "vitest";
import { resetData } from "../../src/app/scenarios/data";
import { bankingText } from "../../src/game/day-end";
import { quitNeedsConfirm } from "../../src/game/Scorecard";
import { runProgress } from "../../src/app/play/run-progress";
import {
  dropOldCheckpoints,
  emptyProgress,
  loadProgress,
  recordDay,
  updateProgress,
} from "../../src/app/scenarios/progress";
import { MemoryStorage } from "../../src/platform/storage-memory";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

vi.setConfig({ testTimeout: 30_000 });

const ID = "preset/full-scenario-test";

/** Plays Monday as `variant` up to the first finished quiz; returns the playtest. */
function playMonday(variant: string): Playtest {
  const g = new Playtest(demoScenario(variant));
  expect(g.walkToCoworker("mira-at-office")).toBe(true);
  const offer = g.talkTo("mira-at-office")?.offer;
  const attempt = g.accept(offer?.id ?? "");
  g.answerTrivia(attempt?.id ?? "", true);
  expect(g.tasks("completed")).toHaveLength(1);
  return g;
}

describe("High scores and EP bank (round-3 15, 23, #98; SCR-310)", () => {
  it("banks a finished day, and leaving mid-run keeps only that", async () => {
    const storage = new MemoryStorage();
    const run = { id: ID, variant: "alice" };
    const warn = vi.fn();

    // Leaving before the day ends: nothing is banked, and the run is not stored.
    const left = runProgress(storage, warn, run);
    const g = playMonday("alice");
    await left.settled();
    expect(await loadProgress(storage, ID)).toMatchObject({ ep: 0, best: {} });

    const progress = runProgress(storage, warn, run);
    const played = new Playtest(demoScenario("alice"), { progress });
    expect(played.walkToCoworker("mira-at-office")).toBe(true);
    played.answerTrivia(played.accept(played.talkTo("mira-at-office")?.offer?.id ?? "")?.id ?? "");
    const { ep, pp } = played.run;
    expect(ep).toBe(g.run.ep);
    played.endDay();
    await progress.settled();
    const stored = await loadProgress(storage, ID);
    expect(stored.ep).toBe(ep);
    expect(stored.best.alice).toMatchObject({ pp, day: 1 });
    expect(Object.keys(stored).sort()).toEqual(["banked", "best", "ep", "lastPlayed", "version"]);
    expect(warn).not.toHaveBeenCalled();
  });

  it("adds only the extra when a day is finished again, in this run or a new one", async () => {
    const storage = new MemoryStorage();
    const run = { id: ID, variant: "alice" };
    const progress = runProgress(storage, vi.fn(), run);
    const g = playMonday("alice");
    const { ep } = g.run;
    const info = { day: 0, dayEp: ep, pp: g.run.pp };
    expect(await progress.onDayEnd(info)).toEqual({ day: 0, earned: ep, before: 0, added: ep });
    // Back to Monday morning in the same run, then a new run after leaving.
    expect(await progress.onDayEnd(info)).toMatchObject({ before: ep, added: 0 });
    const again = runProgress(storage, vi.fn(), run);
    const more = await again.onDayEnd({ ...info, dayEp: ep + 2 });
    expect(more).toEqual({ day: 0, earned: ep + 2, before: ep, added: 2 });
    expect((await loadProgress(storage, ID)).ep).toBe(ep + 2);
    expect(bankingText(more, "Monday")).toContain("only the extra 2 EP was added");
  });

  it("removes checkpoints that older versions stored", async () => {
    const storage = new MemoryStorage();
    const old = { variant: "alice", seed: 7, day: 1, save: "{}" };
    const put = (key: string, p: object): Promise<void> =>
      storage.putImage(key, new Blob([JSON.stringify(p)]));
    await put("progress:a", { version: 1, ep: 4, best: {}, checkpoint: old });
    await put("progress:b", { version: 1, ep: 0, best: {}, checkpoint: old });
    await dropOldCheckpoints(storage);
    expect(await storage.listImageKeys()).toEqual(["progress:a"]);
    expect(await (await storage.getImage("progress:a"))?.text()).not.toContain("checkpoint");
    expect((await loadProgress(storage, "a")).ep).toBe(4);
  });

  it("keeps Bob's best PP apart from Alice's while EP is shared", async () => {
    const storage = new MemoryStorage();
    await updateProgress(storage, ID, (p) =>
      recordDay(p, { variant: "alice", pp: 8, dayEp: 3, day: 1, at: "a" }),
    );
    const { progress } = await updateProgress(storage, ID, (p) =>
      recordDay(p, { variant: "bob", pp: 5, dayEp: 4, day: 1, at: "b" }),
    );
    expect(progress.ep).toBe(7);
    expect(progress.best).toEqual({
      alice: { pp: 8, at: "a", day: 1 },
      bob: { pp: 5, at: "b", day: 1 },
    });
  });
});

describe("Quit confirmation and Data reset (round-3b 12)", () => {
  it("asks before quitting only when the run has EP or PP", () => {
    expect(quitNeedsConfirm({ ep: 0, pp: 0 })).toBe(false);
    expect(quitNeedsConfirm({ ep: 1, pp: 0 })).toBe(true);
    expect(quitNeedsConfirm({ ep: 0, pp: 2 })).toBe(true);
    expect(quitNeedsConfirm(undefined)).toBe(false);
  });

  it("the Data tab reset of progress leaves nothing behind", async () => {
    const storage = new MemoryStorage();
    await updateProgress(storage, ID, (p) =>
      recordDay(p, { variant: "alice", pp: 3, dayEp: 5, at: "t", day: 2 }),
    );
    const none = { resetSettings: () => Promise.resolve(), forgetFolder: () => Promise.resolve() };
    await resetData(storage, ["progress"], none);
    expect(await loadProgress(storage, ID)).toEqual(emptyProgress());
  });
});
