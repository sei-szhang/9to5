import { describe, expect, it } from "vitest";
import { Autopilot } from "../../src/game/autopilot";
import { reachability, stepKey } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";
import { toppleAndCo } from "../helpers/topple-and-co";
import { testWorld } from "../helpers/test-world";
import { autoPlay } from "../helpers/autoplay";

const ALL_DAYS = [true, true, true, true, true];

describe("auto play", () => {
  for (const character of ["juno", "milo", "amara", "kit"])
    it(`passes every day of Topple & Co. as ${character}`, () => {
      const r = autoPlay(toppleAndCo(character));
      expect(r.passed).toEqual(ALL_DAYS);
    });

  it("turns to what it walked to before acting on it (SCR-1595)", () => {
    const world = testWorld("tutorial-objectives", "nia");
    const g = new Playtest(world);
    const turned = new Set<string>();
    const acts: string[] = [];
    const pilot = new Autopilot(g.run, {
      context: () => ({ reachable: reachability(world)(g.run), whereIs: () => undefined }),
      minute: () => g.state().minute,
      at: () => true,
      face: (step) => {
        const key = stepKey(step);
        const first = !turned.has(key);
        turned.add(key);
        acts.push(first ? "turn" : "act");
        return first;
      },
      walk: () => undefined,
      walking: () => false,
      skipTo: () => undefined,
      teleport: () => undefined,
      stepOut: () => undefined,
    });
    expect(pilot.tick()).toBe("walking");
    expect(pilot.tick()).toBe("did");
    expect(acts).toEqual(["turn", "act"]);
  });

  it("leaves out work that no objective needs", () => {
    const { g } = autoPlay(toppleAndCo());
    const done = [...g.run.attempts.values()]
      .filter((a) => a.status === "completed")
      .map((a) => a.offer.task.id);
    // Friday's goals and a bonus task are done; errands and newsletters are not.
    expect(done).toEqual(expect.arrayContaining(["cut-the-ribbon", "placemat", "surprise-card"]));
    for (const id of ["tea-run", "good-pen", "party-cake", "times-fri"])
      expect(done).not.toContain(id);
  });

  it("passes days that ask for points, a task or an epic in the test world", () => {
    const r = autoPlay(testWorld("tutorial-objectives", "nia"));
    expect(r.passed).toEqual(ALL_DAYS);
  });

  it("never plays the games of objects, which no objective asks for", () => {
    const { g } = autoPlay(testWorld("tutorial-object-games"));
    expect([...(g.run.snapshot().objectGames?.keys() ?? [])]).toEqual([]);
  });
});
