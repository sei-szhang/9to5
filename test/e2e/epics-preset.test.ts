import { describe, expect, it } from "vitest";
import { Playtest } from "../helpers/playtest";
import { testScenario } from "../helpers/test-scenario";

/** Signs in with Devon, the first task of both scenarios. */
function signIn(g: Playtest): void {
  expect(g.walkToCoworker("devon-at-office")).toBe(true);
  const id = g.talkTo("devon-at-office")?.offer?.id ?? "";
  g.accept(id);
  g.answerTrivia(id);
}

function parcel(g: Playtest): void {
  g.accept("mon-parcel");
  expect(g.walkToPickup("west-parcel")).toBe(true);
  expect(g.pickUp("west-parcel")).toHaveLength(1);
  expect(g.walkToCoworker("mira-at-office")).toBe(true);
  expect(g.run.turnIn("mira-at-office")).toHaveLength(1);
}

function stock(g: Playtest): void {
  g.accept("mon-stock");
  expect(g.walkToCoworker("sam-in-kitchen")).toBe(true);
  expect(g.run.confirmTalk("mon-stock")).toBe(true);
}

/** Task chains and epics, each in its own test scenario (SCR-240 to SCR-242). */
describe("Test: Task chains", () => {
  it("opens each task after the one before", () => {
    const g = new Playtest(testScenario("test-task-chains"), { dayLengthMinutes: 60 });
    expect(g.run.canAccept("mon-parcel")).toBe(false);
    signIn(g);
    expect(g.run.canAccept("mon-parcel")).toBe(true);
    expect(g.run.canAccept("mon-stock")).toBe(false);
    parcel(g);
    expect(g.run.canAccept("mon-stock")).toBe(true);
    stock(g);
    expect(g.tasks("completed")).toHaveLength(3);
    expect(g.run.epics()).toEqual([]);
  });
});

describe("Test: Epics", () => {
  it("takes the tasks in any order and pays the epic's reward", () => {
    const g = new Playtest(testScenario("test-epics"), { dayLengthMinutes: 60 });
    expect(g.run.canAccept("mon-stock")).toBe(true);
    stock(g);
    parcel(g);
    signIn(g);
    expect(g.notifications.map((n) => n.text)).toContain(
      "Epic complete: First day setup. Epic reward: 5 EP, 10 PP.",
    );
    expect(g.run.epics()[0]?.done).toBe(3);
  });
});
