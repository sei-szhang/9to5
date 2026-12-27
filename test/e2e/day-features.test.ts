import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { runProgress } from "../../src/app/play/run-progress";
import { isUnlocked, loadProgress } from "../../src/app/worlds/progress";
import { leaveBlocked, workWeekApps } from "../../src/game/WorkWeekLayer";
import { MemoryStorage } from "../../src/platform/storage-memory";
import { itemMarks, loadPackage } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";
import { testWorld } from "../helpers/test-world";
import { paying } from "../helpers/paying";

const places = testWorld("tutorial-task-places");
const home = testWorld("tutorial-going-home");
const endings = testWorld("tutorial-endings");

/** Accepts today's mail task, plays it where it is done and returns to the computer. */
function doTask(g: Playtest, offerId: string, place: string): void {
  g.walkToComputer();
  expect(g.accept(offerId)?.status).toBe("active");
  g.walkToPickup(place);
  expect(g.useObject(place)?.task?.id).toBe(offerId);
  if (g.run.attempts.get(offerId)?.game) g.playGame(offerId);
  else {
    const q = g.run.attempts.get(offerId)?.trivia?.questions[0];
    g.run.answer(offerId, q?.id ?? "", q?.correctChoiceId ?? "");
  }
  expect(g.run.attempts.get(offerId)?.status).toBe("completed");
  g.walkToComputer();
}

/** Talks to Devon on Monday with `choice`, then goes home: that day ends the run. */
function playWeek(choice: "bold" | "safe" | undefined): Playtest {
  const g = new Playtest(endings);
  if (choice) {
    g.walkToNpc("devon-by-desk");
    expect(g.run.answerPrompt("devon-by-desk", choice)).toBeDefined();
  }
  for (let day = 0; day < g.run.dayCount; day += 1) {
    g.walkToComputer();
    expect(g.leaveWork()).toBe(true);
    if (day < g.run.dayCount - 1) g.nextDay();
  }
  return g;
}

describe("Tutorial: Tasks at a place, Leaving work early and Endings (SCR-570 to 572)", () => {
  it("marks a task's place and says where it is", () => {
    const g = new Playtest(places);
    expect(itemMarks(g.run).has("west-copier")).toBe(false);
    const a = g.accept("mon-unjam-copier");
    expect(a && g.run.placeToGo(a)).toMatch(/^at the copier/);
    expect(itemMarks(g.run).get("west-copier")).toBe("?");
    g.playGame("mon-unjam-copier");
    expect(itemMarks(g.run).has("west-copier")).toBe(false);
  });

  it("does all three tasks where they are, from the first morning", () => {
    const g = new Playtest(places);
    doTask(g, "mon-unjam-copier", "west-copier");
    doTask(g, "mon-shelf-check", "break-shelf");
    doTask(g, "mon-desk-review", "team-desk");
  });

  it("offers leaving work only once the day's work is done, and lists what is left", () => {
    const g = new Playtest(home);
    g.walkToComputer();
    expect(g.run.goHome()?.ready).toBe(false);
    expect(g.run.goHome()?.waiting).not.toHaveLength(0);
    expect(g.leaveWork()).toBe(false);
    expect(leaveBlocked(g.run)).toMatch(/^First: /);
    doTask(g, "mon-shelf-check", "break-shelf");
    expect(g.run.goHome()).toMatchObject({ ready: true, waiting: [] });
    expect(leaveBlocked(g.run)).toBeUndefined();
    expect(g.leaveWork()).toBe(true);
    expect(g.dayOver).toBe(true);
    expect(g.run.dayReport(0)?.passed).toBe(true);
    // Monday is this world's only day, so no next morning is kept.
    expect(g.saves).toEqual([]);
  });
  it("shows Leave Work, grayed with the reason, on a day that does not offer it", () => {
    const apps = workWeekApps(new Playtest(places).run, vi.fn(), vi.fn());
    expect(apps.find((a) => a.id === "leave-work")).toMatchObject({
      last: true,
      blocked: "You can't leave early today.",
    });
  });
  it("ends the week with a text picked by Monday's answer", () => {
    expect(playWeek("bold").run.ending()?.title).toBe("The one who ships");
    const careful = playWeek("safe").run.ending();
    expect(careful?.title).toBe("The careful one");
    expect(careful?.lines.at(-1)).toBe("See you tomorrow.");
    expect(playWeek(undefined).run.ending()?.title).toBe("A day done");
  });

  it("forgets a day's answers when the day is tried again", () => {
    const g = new Playtest(endings);
    const start = g.run.snapshot();
    g.walkToNpc("devon-by-desk");
    g.run.answerPrompt("devon-by-desk", "bold");
    expect(g.run.ending()?.title).toBe("The one who ships");
    g.run.restore(start);
    expect(g.run.ending()?.title).toBe("A day done");
  });
});

describe("ending multipliers and scenario unlocks (SCR-1510, SCR-1511)", () => {
  /** The Analyst's run, told to Devon boldly, with day ends banked as Play does. */
  async function bank(storage: MemoryStorage, auto = false): Promise<Playtest> {
    const progress = runProgress(storage, vi.fn(), { id: "endings", scenario: "alice" });
    const g = new Playtest(paying(endings), { progress });
    g.run.autoplayed = auto;
    g.walkToNpc("devon-by-desk");
    g.run.answerPrompt("devon-by-desk", "bold");
    for (let day = 0; day < g.run.dayCount; day += 1) {
      g.walkToComputer();
      expect(g.leaveWork()).toBe(true);
      if (day < g.run.dayCount - 1) g.nextDay();
    }
    await progress.settled();
    return g;
  }

  it("adds Reputation, then multiplies the week's EP and PP once, and marks the scenario beaten", async () => {
    const storage = new MemoryStorage();
    const g = await bank(storage);
    const ep = g.run.earnings.reduce((sum, e) => sum + e.ep, 0);
    expect(ep).toBeGreaterThan(0);
    const rep = Math.round(g.run.reputation);
    expect(rep).toBeGreaterThan(0);
    const first = await loadProgress(storage, "endings");
    expect(first.ep).toBe((ep + rep) * 2);
    expect(first.best.alice?.pp).toBe(Math.round((g.run.pp + rep) * 1.5));
    expect(first.beaten).toEqual(["alice"]);
    expect(isUnlocked(first, "alice")).toBe(true);

    await bank(storage);
    expect((await loadProgress(storage, "endings")).ep).toBe(first.ep);
  });

  it("leaves a week auto play had a hand in unbeaten", async () => {
    const storage = new MemoryStorage();
    await bank(storage, true);
    const p = await loadProgress(storage, "endings");
    expect(p.beaten).toBeUndefined();
    expect(p.ep).toBe(0);
  });
});

describe("a world's days (SCR-1585)", () => {
  it("ends the run on its last day, and offers no next morning", () => {
    const g = new Playtest(endings);
    expect(g.run.dayCount).toBe(1);
    g.walkToComputer();
    expect(g.leaveWork()).toBe(true);
    expect(g.saves).toEqual([]);
  });

  it("refuses day lists and deadlines past the last day", () => {
    const read = (n: string): unknown =>
      JSON.parse(readFileSync(`content/tutorial/tutorial-endings/${n}`, "utf8"));
    const load = loadPackage(
      (n) => (n === "tutorial-endings.world" ? { ...(read(n) as object), days: 2 } : read(n)),
      "tutorial-endings.world",
      {
        asset: (p) => new Uint8Array(readFileSync(`content/tutorial/tutorial-endings/${p}`)),
        now: "2000-01-01T00:00:00.000Z",
        appVersion: "test",
      },
    );
    expect(load.problems.map((p) => p.message)).toContain(
      "Days must be the world's 2 days from Monday (mon,tue), once each, in order.",
    );
  });
});
