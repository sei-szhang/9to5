import { describe, expect, it } from "vitest";
import type { WorkWeekRun } from "../../src/workweek";
import { fillStation } from "../../src/workweek";
import { HELP_TIPS } from "../../src/game/help-topics";
import { watchHelp } from "../../src/game/help-watch";
import { demoWorld } from "../helpers/demo-world";
import { paying } from "../helpers/paying";
import { Playtest } from "../helpers/playtest";
import { fixtureWorld } from "../helpers/test-world";

describe("In-game help for each first (SCR-2480)", () => {
  it("explains the first task, its EP and its PP once each", () => {
    const g = new Playtest(paying(demoWorld()));
    const watch = watchHelp(g.run);
    expect(watch.check()).toEqual([]);
    g.walkToNpc("mira-at-office");
    // The walk discovers rooms, which pay EP.
    expect(watch.check()).toEqual(["ep"]);
    const task = g.accept(g.talkTo("mira-at-office")?.offer?.id ?? "");
    expect(watch.check()).toEqual(["task"]);
    g.answerTrivia(task?.id ?? "");
    // The task also meets an objective.
    expect(watch.check()).toEqual(["pp", "objective"]);
    expect(watch.check()).toEqual([]);
  });

  it("explains the first collectible once", () => {
    const g = new Playtest(fixtureWorld("collectibles"));
    const watch = watchHelp(g.run);
    watch.check();
    g.takeCollectible("brass-gear");
    expect(watch.check()).toContain("collectible");
    g.takeCollectible("windup-key");
    expect(watch.check()).toEqual([]);
  });

  /** A run of which only what help watches is filled in. */
  function fakeRun() {
    const state = {
      now: 0,
      reputation: 50,
      awards: [] as { scores: Record<string, number> }[],
      met: [false, true],
    };
    const run = {
      get now() {
        return state.now;
      },
      get reputation() {
        return state.reputation;
      },
      get socialAwards() {
        return state.awards;
      },
      attempts: new Map(),
      earnings: [],
      collections: () => [],
      dayReport: () => ({ goals: state.met.map((met) => ({ met })) }),
    } as unknown as WorkWeekRun;
    return { run, state };
  }

  const none = { skill: 0, vibe: 0, power: 0, rules: 0 };

  it("tells a gain from a loss, and only the first of either", () => {
    const { run, state } = fakeRun();
    const watch = watchHelp(run);
    watch.check();
    state.reputation = 45;
    state.awards.push({ scores: none });
    expect(watch.check()).toEqual(["reputation-down"]);
    state.awards.push({ scores: { ...none, vibe: 5 } });
    state.reputation = 60;
    expect(watch.check()).toEqual(["social-up"]);
  });

  it("counts an objective that turns met, not one the day began with", () => {
    const { run, state } = fakeRun();
    const watch = watchHelp(run);
    expect(watch.check()).toEqual([]);
    state.now = 1440;
    state.met = [true, true];
    expect(watch.check()).toEqual([]);
    state.now = 2880;
    state.met = [false, false];
    watch.check();
    state.met = [true, false];
    expect(watch.check()).toEqual(["objective"]);
  });

  it("names the world's own apps", () => {
    const words = { name: "desk", apps: { tasks: "Jobs", me: "Badge" } };
    const said = Object.values(HELP_TIPS).flatMap((tip) => tip.lines);
    const filled = said.map((line) => fillStation(line, words as never));
    expect(filled.join(" ")).toContain("Jobs");
    expect(filled.join(" ")).toContain("Badge");
    expect(filled.join(" ")).not.toContain("{");
  });
});
