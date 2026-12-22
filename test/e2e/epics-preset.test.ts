import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { loadPackage, type Scenario } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";

vi.setConfig({ testTimeout: 60_000 });

const DIR = "content/preset/test-epics/";
const F1 = "f1-floor";
const STORAGE = "f1-door-storage";

function scenario(): Scenario {
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "test-epics.scnr",
    {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
  expect(load.problems).toEqual([]);
  if (!load.scenario) throw new Error("no scenario");
  return load.scenario;
}

/** A three-task epic played to the end (SCR-240 to SCR-242). */
describe("Test: Epics preset", () => {
  it("opens each task after the one before, unlocking a door on the way", () => {
    const g = new Playtest(scenario(), { dayLengthMinutes: 60 });
    const said = (): string[] => g.notifications.map((n) => n.text);
    // The errands wait in the Inbox until the sign-in is done.
    expect(g.run.canAccept("mon-parcel")).toBe(false);
    expect(g.walkToRoom(F1, "f1-storage")).toBe(false);
    expect(g.run.access.isLocked(STORAGE)).toBe(true);

    expect(g.walkToCoworker("devon-at-office")).toBe(true);
    const offer = g.talkTo("devon-at-office")?.offer;
    g.accept(offer?.id ?? "");
    // Coworkers in the chain say what comes first.
    expect(g.run.chainHints("mira-at-office")).toEqual([
      '"Collect your welcome parcel" comes after "Sign in". Finish that first.',
    ]);
    g.answerTrivia(offer?.id ?? "");
    expect(g.run.canAccept("mon-stock")).toBe(false);

    g.accept("mon-parcel");
    expect(g.walkToPickup("west-parcel")).toBe(true);
    expect(g.pickUp("west-parcel")).toHaveLength(1);
    expect(g.walkToCoworker("mira-at-office")).toBe(true);
    expect(g.run.turnIn("mira-at-office")).toHaveLength(1);
    expect(said()).toContain("Task reward: you unlocked Supply storage 108.");

    // The next step is in the Inbox: the notice, the task list and Sam all say so.
    const inbox = "Accept it in your Inbox, at your computer";
    expect(said()).toContain(`Now available: Count the stock with Sam. ${inbox}.`);
    expect(g.run.epics()[0]?.tasks[2]).toMatchObject({ state: "open", next: inbox });
    expect(g.walkToCoworker("sam-in-storage")).toBe(true);
    expect(g.run.chainHints("sam-in-storage")).toEqual([
      `About "Count the stock with Sam": ${inbox}.`,
    ]);
    g.accept("mon-stock");
    expect(g.run.chainHints("sam-in-storage")).toEqual([]);
    expect(g.talkTo("sam-in-storage")?.talkTasks.map((a) => a.id)).toEqual(["mon-stock"]);
    expect(g.run.confirmTalk("mon-stock")).toBe(true);
    expect(said()).toContain("Epic complete: First day setup. Epic reward: 5 EP, 10 PP.");
    expect(said()).toContain("Task reward: you unlocked Floor 2.");
    expect(g.run.epics()[0]?.done).toBe(3);
    expect(g.walkToRoom("f2-floor", "f2-hoteling")).toBe(true);
  });

  it("goes on after a missed unlock, and says what stays locked (SCR-330)", () => {
    const base = scenario();
    // Here the sign-in quiz opens the storage room, not the parcel.
    const tasks = base.files.taskBank.tasks.map((t) => {
      const { ep, ppMin, ppMax } = t.reward;
      const unlock = t.id === "setup-sign-in" ? { unlock: [STORAGE] } : {};
      return { ...t, reward: { ep, ppMin, ppMax, ...unlock } };
    });
    const files = { ...base.files, taskBank: { ...base.files.taskBank, tasks } };
    const play = (right: boolean): Playtest => {
      const g = new Playtest({ ...base, files }, { dayLengthMinutes: 60 });
      expect(g.walkToCoworker("devon-at-office")).toBe(true);
      const id = g.talkTo("devon-at-office")?.offer?.id ?? "";
      g.accept(id);
      g.answerTrivia(id, right);
      return g;
    };
    const missed = play(false);
    expect(missed.run.epics()[0]).toMatchObject({ done: 1, stillLocked: ["Supply storage 108"] });
    expect(missed.run.canAccept("mon-parcel")).toBe(true);
    expect(play(true).run.epics()[0]).toMatchObject({ done: 1, stillLocked: [] });
  });
});
