import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { itemMarks, loadPackage, type Scenario } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";

vi.setConfig({ testTimeout: 60_000 });

const DIR = "content/preset/test-day-features/";

function load(): Scenario {
  const loaded = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "test-day-features.scnr",
    {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
  if (!loaded.scenario) throw new Error(JSON.stringify(loaded.problems));
  return loaded.scenario;
}

const scenario = load();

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

const WEEK = [
  ["mon-unjam-copier", "west-copier"],
  ["tue-shelf-check", "break-shelf"],
  ["wed-desk-review", "team-desk"],
  ["thu-copier-again", "west-copier"],
  ["fri-last-shelf", "break-shelf"],
] as const;

/** Talks to Devon on Monday with `choice`, then does every day's task and goes home. */
function playWeek(choice: "bold" | "safe" | undefined): Playtest {
  const g = new Playtest(scenario);
  if (choice) {
    g.walkToCoworker("devon-by-desk");
    expect(g.run.answerPrompt("devon-by-desk", choice)).toBeDefined();
  }
  for (const [day, [offer, place]] of WEEK.entries()) {
    doTask(g, offer, place);
    expect(g.goHome()).toBe(true);
    if (day < 4) g.nextDay();
  }
  return g;
}

describe("Test: Places, going home, endings (SCR-570 to 572)", () => {
  it("marks a task's place and says where it is", () => {
    const g = new Playtest(scenario);
    expect(itemMarks(g.run).has("west-copier")).toBe(false);
    const a = g.accept("mon-unjam-copier");
    expect(a && g.run.placeToGo(a)).toMatch(/^at the copier/);
    expect(itemMarks(g.run).get("west-copier")).toBe("?");
    g.playGame("mon-unjam-copier");
    expect(itemMarks(g.run).has("west-copier")).toBe(false);
  });

  it("offers going home only once the day's work is done, and lists what is left", () => {
    const g = new Playtest(scenario);
    g.walkToComputer();
    expect(g.run.goHome()?.ready).toBe(false);
    expect(g.run.goHome()?.waiting).not.toHaveLength(0);
    expect(g.goHome()).toBe(false);
    doTask(g, "mon-unjam-copier", "west-copier");
    expect(g.run.goHome()).toMatchObject({ ready: true, waiting: [] });
    expect(g.goHome()).toBe(true);
    expect(g.dayOver).toBe(true);
    expect(g.run.dayReport(0)?.passed).toBe(true);
    expect(g.saves.map((s) => s.day)).toEqual([1]);
  });

  it("ends the week with a text picked by Monday's answer", () => {
    expect(playWeek("bold").run.ending()?.title).toBe("The one who ships");
    const careful = playWeek("safe").run.ending();
    expect(careful?.title).toBe("The careful one");
    expect(careful?.lines.at(-1)).toBe("See you on Monday.");
    expect(playWeek(undefined).run.ending()?.title).toBe("A week done");
  });

  it("forgets a day's answers when the day is tried again", () => {
    const g = new Playtest(scenario);
    const start = g.run.snapshot();
    g.walkToCoworker("devon-by-desk");
    g.run.answerPrompt("devon-by-desk", "bold");
    expect(g.run.ending()?.title).toBe("The one who ships");
    g.run.restore(start);
    expect(g.run.ending()?.title).toBe("A week done");
  });
});
