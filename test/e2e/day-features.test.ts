import { describe, expect, it, vi } from "vitest";
import { leaveBlocked, workWeekApps } from "../../src/game/WorkWeekLayer";
import { itemMarks } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";
import { testScenario } from "../helpers/test-scenario";

const places = testScenario("test-task-places");
const home = testScenario("test-going-home");
const endings = testScenario("test-endings");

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

/** Talks to Devon on Monday with `choice`, then goes home every day. */
function playWeek(choice: "bold" | "safe" | undefined): Playtest {
  const g = new Playtest(endings);
  if (choice) {
    g.walkToCoworker("devon-by-desk");
    expect(g.run.answerPrompt("devon-by-desk", choice)).toBeDefined();
  }
  for (let day = 0; day < 5; day += 1) {
    g.walkToComputer();
    expect(g.leaveWork()).toBe(true);
    if (day < 4) g.nextDay();
  }
  return g;
}

describe("Test: Tasks at a place, Leaving work early and Endings (SCR-570 to 572)", () => {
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
    expect(g.saves.map((s) => s.day)).toEqual([1]);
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
    expect(careful?.lines.at(-1)).toBe("See you on Monday.");
    expect(playWeek(undefined).run.ending()?.title).toBe("A week done");
  });

  it("forgets a day's answers when the day is tried again", () => {
    const g = new Playtest(endings);
    const start = g.run.snapshot();
    g.walkToCoworker("devon-by-desk");
    g.run.answerPrompt("devon-by-desk", "bold");
    expect(g.run.ending()?.title).toBe("The one who ships");
    g.run.restore(start);
    expect(g.run.ending()?.title).toBe("A week done");
  });
});
