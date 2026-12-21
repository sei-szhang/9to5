import { describe, expect, it, vi } from "vitest";
import { resetData } from "../../src/app/scenarios/data";
import { quitNeedsConfirm } from "../../src/game/Scorecard";
import {
  applyDayEnd,
  clearCheckpoint,
  emptyProgress,
  checkpointSave,
  loadProgress,
  recordDay,
  resetScores,
  saveProgress,
  updateProgress,
  withCheckpoint,
} from "../../src/app/scenarios/progress";
import { RunStats } from "../../src/game/run-stats";
import type { RunSave } from "../../src/game/Scorecard";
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

describe("High scores, EP bank and morning checkpoint (round-3 15, 23, #98)", () => {
  it("finishes a day as Alice, banks it, resets it, and resumes from the morning checkpoint", async () => {
    const storage = new MemoryStorage();
    const g = playMonday("alice");
    const ep = g.run.ep;
    const pp = g.run.pp;
    expect(ep).toBeGreaterThan(0);

    // The day ends: the app records the score and the EP, then the player saves the morning.
    g.skipTo(0, 17 * 60);
    await updateProgress(storage, ID, (p) =>
      recordDay(p, { variant: "alice", pp, epGain: ep, at: "2026-12-21T17:00:00.000Z", day: 1 }),
    );
    const morning: RunSave = {
      day: 1,
      run: g.run.snapshot(),
      stats: new RunStats().snapshot(),
      discovery: { rooms: [] },
    };
    await updateProgress(storage, ID, (p) => withCheckpoint(p, "alice", 7, morning));

    // A page reload: nothing in memory, everything from storage.
    const reloaded = await loadProgress(storage, ID);
    expect(reloaded.best.alice).toEqual({ pp, at: "2026-12-21T17:00:00.000Z", day: 1 });
    expect(reloaded.best.bob).toBeUndefined();
    expect(reloaded.ep).toBe(ep);
    expect(reloaded.checkpoint?.seed).toBe(7);
    const save = checkpointSave(reloaded, "alice");
    expect(checkpointSave(reloaded, "bob")).toBeUndefined();
    expect(save?.day).toBe(1);

    // Resuming puts a fresh run back to the checkpoint state.
    const fresh = new Playtest(demoScenario("alice"), { seed: reloaded.checkpoint?.seed ?? 0 });
    expect(fresh.run.ep).toBe(0);
    if (save?.run) fresh.run.restore(save.run);
    expect(fresh.run.ep).toBe(ep);
    expect(fresh.run.pp).toBe(pp);
    expect(fresh.tasks("completed")).toHaveLength(1);

    // Reset clears EP and PP but leaves the checkpoint.
    await saveProgress(storage, ID, resetScores(reloaded));
    const cleared = await loadProgress(storage, ID);
    expect(cleared.ep).toBe(0);
    expect(cleared.best).toEqual({});
    expect(checkpointSave(cleared, "alice")?.day).toBe(1);
  });

  it("keeps Bob's best PP apart from Alice's while EP is shared", async () => {
    const storage = new MemoryStorage();
    await updateProgress(storage, ID, (p) =>
      recordDay(p, { variant: "alice", pp: 8, epGain: 3, at: "a" }),
    );
    const { progress } = await updateProgress(storage, ID, (p) =>
      recordDay(p, { variant: "bob", pp: 5, epGain: 4, at: "b" }),
    );
    expect(progress.ep).toBe(7);
    expect(progress.best).toEqual({
      alice: { pp: 8, at: "a", day: 0 },
      bob: { pp: 5, at: "b", day: 0 },
    });
  });
});

describe("End run, auto-save and quit confirmation (round-3b 12)", () => {
  it("auto-saves at the day end, survives a reload, and End run keeps EP and PP but drops the checkpoint", async () => {
    const storage = new MemoryStorage();
    const g = playMonday("alice");
    const { ep, pp } = g.run;
    expect(quitNeedsConfirm(g.run)).toBe(true);
    g.skipTo(0, 17 * 60);
    const morning: RunSave = {
      day: 1,
      run: g.run.snapshot(),
      stats: new RunStats().snapshot(),
      discovery: { rooms: [] },
    };
    await updateProgress(storage, ID, (p) =>
      applyDayEnd(p, { variant: "alice", seed: 7, day: 0, pp, epGain: ep, at: "t", save: morning }),
    );

    const reloaded = await loadProgress(storage, ID);
    expect(checkpointSave(reloaded, "alice")?.day).toBe(1);
    expect(reloaded.ep).toBe(ep);

    // "End run": the run is over, what was banked stays.
    await updateProgress(storage, ID, clearCheckpoint);
    const ended = await loadProgress(storage, ID);
    expect(ended.checkpoint).toBeUndefined();
    expect(ended.ep).toBe(ep);
    expect(ended.best.alice).toMatchObject({ pp, day: 1 });
  });

  it("asks before quitting only when the run has EP or PP", () => {
    expect(quitNeedsConfirm({ ep: 0, pp: 0 })).toBe(false);
    expect(quitNeedsConfirm({ ep: 1, pp: 0 })).toBe(true);
    expect(quitNeedsConfirm({ ep: 0, pp: 2 })).toBe(true);
    expect(quitNeedsConfirm(undefined)).toBe(false);
  });

  it("the Data tab reset of progress and checkpoints leaves scenarios alone", async () => {
    const storage = new MemoryStorage();
    await updateProgress(storage, ID, (p) =>
      applyDayEnd(p, {
        variant: "alice",
        seed: 1,
        day: 1,
        pp: 3,
        epGain: 5,
        at: "t",
        save: undefined,
      }),
    );
    const none = { resetSettings: () => Promise.resolve(), forgetFolder: () => Promise.resolve() };
    await resetData(storage, ["progress"], none);
    expect(await loadProgress(storage, ID)).toEqual(emptyProgress());
  });
});
