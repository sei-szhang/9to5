import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { accessNames, planWeek, WorkWeekRun, type World } from "../../src/workweek";
import { testWorld } from "../helpers/test-world";

const TUTORIALS = readdirSync("content/tutorial").filter((n) => n.startsWith("tutorial-"));
/** A Challenge has no days; collectibles are left to the player by auto play. */
const BY_HAND = ["tutorial-challenge", "tutorial-collectibles"];

/** Whether auto play's rehearsal meets the first day's objective with `seed`. */
function passes(world: World, seed: number): boolean {
  const work = planWeek(world, seed);
  let step = work.next();
  while (!step.done) step = work.next();
  return step.value.passes[0] === true;
}

describe("tutorial worlds (SCR-1974)", () => {
  it.each(TUTORIALS)("%s is one day with an objective", (id) => {
    const world = testWorld(id);
    expect(world.files.days).toBe(1);
    if (id === "tutorial-challenge") return;
    const [day] = world.scenario?.objectives ?? [];
    expect(day?.goals.length).toBeGreaterThan(0);
    expect(day?.goHome).toBeDefined();
  });

  it.each(TUTORIALS.filter((n) => !BY_HAND.includes(n)))("%s can reach its objective", (id) => {
    const world = testWorld(id);
    // Work talks are rolled, so a few weeks are tried.
    expect([1, 2, 3, 4, 5, 6, 7, 8].some((seed) => passes(world, seed))).toBe(true);
  });

  it("ends once the three collectibles are found", () => {
    const world = testWorld("tutorial-collectibles");
    const run = new WorkWeekRun(
      world.files,
      7,
      new Map(),
      undefined,
      accessNames(world.plan),
      world.scenario,
    );
    run.advance(0, 9 * 60);
    expect(run.goHome()?.ready).toBe(false);
    for (const set of world.files.collectibles?.sets ?? [])
      for (const item of set.items) run.takeCollectible(item.id);
    expect(run.goHome()).toMatchObject({ ready: true, auto: true });
  });
});
