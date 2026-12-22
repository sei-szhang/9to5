import { describe, expect, it, vi } from "vitest";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";
import {
  arrangeTasks,
  NO_FILTERS,
  type SortDir,
  type TaskFilters,
  type TaskSort,
} from "../../src/workweek";

const FLOOR = "f1-floor";
const MON = 0;
const TUE = 1;

// Building the demo world is slow on a busy CI runner (issue #112): allow 30 s a test.
vi.setConfig({ testTimeout: 30_000 });

describe("Full Scenario Test (as Alice), scripted playthrough", () => {
  it("starts at the computer on Monday 09:00 with the welcome mail", () => {
    const g = new Playtest(demoScenario());
    const s = g.state();
    expect(s.clockLabel).toBe("9:00 AM");
    expect(s.day).toBe(MON);
    expect(s.unreadMail).toBe(1);
    expect(g.notifications.map((n) => n.text)).toEqual(["New mail: Welcome to the office"]);
    expect(g.canUseComputer()).toBe(true);
    expect(g.useComputer()?.[0]?.subject).toBe("Welcome to the office");
    // Only Alice's start room is explored, and nobody is in reach to talk to.
    expect(s.discoveredRooms).toEqual([`${FLOOR}/f1-office-west`]);
    expect(g.canTalkTo("devon-at-office")).toBe(false);
    expect(g.talkTo("devon-at-office")).toBeUndefined();
  });

  it("explores by walking: doors open and rooms are discovered on the way", () => {
    const g = new Playtest(demoScenario());
    expect(g.discovered(FLOOR, "f1-kitchen")).toBe(false);
    expect(g.walkToRoom(FLOOR, "f1-kitchen")).toBe(true);
    expect(g.roomId()).toBe("f1-kitchen");
    expect(g.discovered(FLOOR, "f1-kitchen")).toBe(true);
    expect(g.discovered(FLOOR, "f1-corridor")).toBe(true);
    // Walking takes game time: the clock moved on from 09:00.
    expect(g.state().minute).toBeGreaterThan(540);
    // The way back works too, and discovery is never forgotten.
    expect(g.walkToComputer()).toBe(true);
    expect(g.canUseComputer()).toBe(true);
    expect(g.discovered(FLOOR, "f1-kitchen")).toBe(true);
  });

  it("walks to a coworker, talks, confirms the talk task and gets the reward notice", () => {
    const g = new Playtest(demoScenario());
    expect(g.accept("mon-talk")?.status).toBe("active");
    expect(g.walkToCoworker("devon-at-office")).toBe(true);
    const view = g.talkTo("devon-at-office");
    expect(view?.name).toBeTruthy();
    expect(view?.talkTasks.map((t) => t.id)).toEqual(["mon-talk"]);
    expect(g.run.confirmTalk("mon-talk")).toBe(true);
    expect(g.tasks("completed").map((t) => t.id)).toEqual(["mon-talk"]);
    expect(g.notifications.at(-1)).toMatchObject({ kind: "reward" });
    expect(g.notifications.at(-1)?.text).toContain("Task complete");
  });

  it("lists mail, task rewards and a finished work talk as stamped events", () => {
    const g = new Playtest(demoScenario());
    g.skipTo(MON, 11 * 60 + 30);
    g.walkToCoworker("devon-at-office");
    const choice = g.talkTo("devon-at-office")?.prompt?.choices[0];
    expect(choice).toBeDefined();
    g.run.answerPrompt("devon-at-office", choice?.id ?? "");
    const events = g.events.entries;
    const talk = events.find((e) => e.text.startsWith("Work talk done"));
    expect(talk).toMatchObject({ kind: "reward" });
    expect(talk?.text).toContain("EP");
    expect(events.some((e) => e.kind === "mail" && e.minute === MON * 1440 + 11 * 60 + 30)).toBe(
      true,
    );
    expect(events.every((e) => e.minute !== undefined && e.minute >= MON * 1440 + 540)).toBe(true);
    for (let i = 1; i < events.length; i++)
      expect(events[i]?.minute ?? 0).toBeGreaterThanOrEqual(events[i - 1]?.minute ?? 0);
  });

  it("takes Mira's task offer in person and finishes the quiz", () => {
    const g = new Playtest(demoScenario());
    expect(g.run.badge("mira-at-office")).toBe("task");
    expect(g.walkToCoworker("mira-at-office")).toBe(true);
    const offer = g.talkTo("mira-at-office")?.offer;
    expect(offer?.task.id).toBe("planning-check");
    const attempt = g.accept(offer?.id ?? "");
    expect(attempt?.trivia?.questions.length).toBe(1);
    g.answerTrivia(attempt?.id ?? "", true);
    expect(g.tasks("completed")).toHaveLength(1);
    expect(g.tasks("completed")[0]?.quality).toBe(1);
    expect(g.run.badge("mira-at-office")).toBe("meeting");
  });

  it("plays the Sudoku task from the inbox, failing once and then solving", () => {
    const g = new Playtest(demoScenario());
    g.skipTo(MON, 11 * 60 + 30);
    expect(g.notifications.map((n) => n.text)).toContain("New mail: A short puzzle break");
    const first = g.accept("mon-puzzle");
    expect(g.playSudoku(first?.id ?? "", false)).toBe("failed");
    const second = g.accept("mon-puzzle-two");
    expect(g.playSudoku(second?.id ?? "", true)).toBe("solved");
    expect(g.state().completedTasks).toEqual(["mon-puzzle", "mon-puzzle-two"]);
  });

  it("help in trivia hides wrong answers, then waits out the 2 h cooldown", () => {
    const g = new Playtest(demoScenario());
    expect(g.walkToCoworker("mira-at-office")).toBe(true);
    const attempt = g.accept(g.talkTo("mira-at-office")?.offer?.id ?? "");
    const id = attempt?.id ?? "";
    expect(g.run.help).toMatchObject({ ready: true, uses: 0 });
    expect(g.run.helpCooldownMinutes).toBe(120);
    const hidden = g.run.helpTrivia(id) ?? [];
    expect(hidden.length).toBeGreaterThan(0);
    const q = attempt?.trivia?.questions[0];
    expect(hidden).not.toContain(q?.correctChoiceId);
    expect(attempt?.trivia?.eliminated[q?.id ?? ""]).toEqual(hidden);
    expect(g.run.help).toMatchObject({ ready: false, minutesLeft: 120, uses: 1 });
    expect(g.run.helpTrivia(id)).toBeUndefined(); // cooling down
    g.wait(100);
    expect(g.run.help.ready).toBe(false);
    g.wait(25);
    expect(g.run.help.ready).toBe(true);
    g.answerTrivia(id, true);
    expect(g.tasks("completed")[0]?.quality).toBe(1);
  });

  it("help in Sudoku fills most of the board without solving it, then cools down", () => {
    const g = new Playtest(demoScenario());
    g.skipTo(MON, 11 * 60 + 30);
    const a = g.accept("mon-puzzle");
    const id = a?.id ?? "";
    const empty = (): number => (a?.sudoku?.board ?? []).flat().filter((v) => v === 0).length;
    const before = empty();
    expect(g.run.helpSudoku(id)).toBe(true);
    expect(empty()).toBeLessThan(before);
    expect(before).toBeGreaterThanOrEqual(4); // 4x4 levels have 4-6 blanks
    expect(empty()).toBe(1); // help leaves exactly one blank to finish
    expect(g.run.help.ready).toBe(false);
    expect(g.run.helpSudoku(id)).toBe(false);
    expect(g.run.submitSudoku(id)).toBe("failed"); // not filled: the player still has to finish
  });

  it("moves through the clock: timed mail, expiry and the next day", () => {
    const g = new Playtest(demoScenario());
    g.wait(60);
    expect(g.state().clockLabel).toBe("10:00 AM");
    expect(g.run.offers.get("mon-trivia")?.status).toBe("open");
    g.skipTo(MON, 14 * 60 + 30);
    expect(g.run.offers.get("mon-trivia")?.status).toBe("expired");
    expect(g.accept("mon-trivia")).toBeUndefined();
    // Walk away, then end the day: the player is back at the computer for Tuesday.
    g.walkToRoom(FLOOR, "f1-kitchen");
    g.nextDay();
    const s = g.state();
    expect(s).toMatchObject({ day: TUE, minute: 540, roomId: "f1-office-west" });
    expect(g.canUseComputer()).toBe(true);
    expect(s.discoveredRooms).toContain(`${FLOOR}/f1-kitchen`);
    expect(g.run.offers.get("tue-puzzle")?.status).toBe("open");
  });

  it("is deterministic: the same script gives the same state", () => {
    const script = (): unknown => {
      const g = new Playtest(demoScenario(), { seed: 11 });
      g.walkToCoworker("devon-at-office");
      g.skipTo(MON, 12 * 60);
      return [g.state(), g.notifications];
    };
    expect(script()).toEqual(script());
  });
});

describe("Full Scenario Test variants (SCR-050)", () => {
  it.each([
    ["alice", "Alice", "f1-office-west", "west-desk"],
    ["bob", "Bob", "f1-office-east", "east-desk"],
  ])(
    "plays as %s: starts in the variant's room at its computer",
    (id, name, room, desk) => {
      const scenario = demoScenario(id);
      expect(scenario.variant?.player.name).toBe(name);
      for (const seed of [1, 2, 3, 99]) {
        const g = new Playtest(scenario, { seed });
        expect(g.scene.startId).toBe(desk);
        expect(g.state().roomId).toBe(room);
        expect(g.canUseComputer()).toBe(true);
      }
      // The run plays the same week: welcome mail, then a walk to a coworker and a talk.
      const g = new Playtest(scenario);
      expect(g.useComputer()?.[0]?.subject).toBe("Welcome to the office");
      expect(g.accept("mon-talk")?.status).toBe("active");
      expect(g.walkToCoworker("devon-at-office")).toBe(true);
      expect(g.talkTo("devon-at-office")?.talkTasks.map((t) => t.id)).toEqual(["mon-talk"]);
      // The next morning starts in the variant's room again.
      g.nextDay();
      expect(g.state()).toMatchObject({ day: TUE, minute: 540, roomId: room });
      // Five playthroughs: 13 s on a fast machine, past the 30 s default on a busy CI runner.
    },
    60_000,
  );

  it("plays every variant on one Furnishings layout that mixes palettes", () => {
    const alice = demoScenario("alice");
    const bob = demoScenario("bob");
    expect(bob.files.setup.files.furnishingLayout).toBe("cfg/furnishings.json");
    expect(alice.files.setup.files.furnishingLayout).toBe("cfg/furnishings.json");
    const palettes = new Set(alice.world.furnishings.map((f) => f.paletteId));
    expect(palettes.has("warm") && palettes.has("cool")).toBe(true);
  });
});

describe("Task board scenario", () => {
  it("sorts and filters accepted tasks and keeps the lifecycle states apart", () => {
    const g = new Playtest(demoScenario());
    g.accept("mon-talk");
    g.accept("mon-trivia");
    const puzzle = g.accept("mon-puzzle");
    g.run.abandon(puzzle?.id ?? "");
    g.skipTo(MON, 14 * 60 + 30);
    const all = [...g.run.attempts.values()];
    const names = (f: Partial<TaskFilters>, k: TaskSort, d?: SortDir): string[] =>
      arrangeTasks(all, { ...NO_FILTERS, ...f }, k, d).map((a) => a.id);
    expect(names({ status: "open" }, "due")).toEqual(["mon-talk"]);
    expect(names({ status: "abandoned" }, "due")).toHaveLength(2); // abandoned and expired
    expect(names({ type: "trivia" }, "due")).toEqual(["mon-trivia"]);
    expect(names({}, "due", "asc")[0]).toBe("mon-trivia"); // due 14:30, the others 17:00
    expect(names({}, "due", "desc").at(-1)).toBe("mon-trivia");
    expect(g.run.earnings).toEqual([]);
  });
});

describe("per-variant help cooldown (SCR-130)", () => {
  /** Accepts Mira's quiz and uses help once; returns the run and the minutes it was locked for. */
  function useHelp(variant: string): Playtest {
    const g = new Playtest(demoScenario(variant));
    expect(g.walkToCoworker("mira-at-office")).toBe(true);
    const attempt = g.accept(g.talkTo("mira-at-office")?.offer?.id ?? "");
    expect(g.run.helpTrivia(attempt?.id ?? "")?.length).toBeGreaterThan(0);
    return g;
  }

  it("Alice waits 2 h and Bob 5 h", () => {
    const alice = useHelp("alice");
    const bob = useHelp("bob");
    expect(alice.run.helpCooldownMinutes).toBe(120);
    expect(bob.run.helpCooldownMinutes).toBe(300);
    expect(alice.run.help.minutesLeft).toBe(120);
    expect(bob.run.help.minutesLeft).toBe(300);
    alice.wait(130);
    bob.wait(130);
    expect(alice.run.help.ready).toBe(true);
    expect(bob.run.help.ready).toBe(false);
  });

  it("is ready again at the start of the next day, whatever is left", () => {
    const bob = useHelp("bob");
    bob.skipTo(0, 12 * 60);
    expect(bob.run.help.ready).toBe(false);
    bob.nextDay();
    expect(bob.run.help).toMatchObject({ ready: true, minutesLeft: 0 });
  });
});
