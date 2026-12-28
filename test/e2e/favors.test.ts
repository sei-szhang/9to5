/**
 * Favors (SCR-2250): the sure, slower way to a Reputation or social capital goal. In every story
 * world, after a day's other work, they alone meet what is left, before the day ends (SCR-2270).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPackage, nextStep, reachability, type World } from "../../src/workweek";
import { playWeek } from "../../tools/difficulty/week";
import { PLAYERS, type Player } from "../../tools/difficulty/players";
import { Playtest } from "../helpers/playtest";

const WEEK = ["mon", "tue", "wed", "thu", "fri"];
const STORY = readdirSync("content/story", { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? [e.name] : [],
);

const json = (path: string): unknown => JSON.parse(readFileSync(path, "utf8")) as unknown;

function load(name: string, scenarioId: string): World {
  const dir = `content/story/${name}/`;
  const result = loadPackage((n) => json(dir + n), `${name}.world`, {
    asset: (p) => (existsSync(dir + p) ? new Uint8Array(readFileSync(dir + p)) : undefined),
    now: "2000-01-01T00:00:00.000Z",
    appVersion: "test",
    scenarioId,
  });
  if (!result.world || result.problems.length > 0) throw new Error(JSON.stringify(result.problems));
  return result.world;
}

const scenarios = STORY.flatMap((name) =>
  (
    json(`content/story/${name}/cfg/scenarios.json`) as { scenarios: { id: string }[] }
  ).scenarios.map((s) => [name, s.id] as const),
);

// Does the day's other work, answers no random question, and is left with the favors (SCR-2270).
const SILENT: Player = { ...PLAYERS[0]!, silent: true };

describe.each(scenarios)("favors in %s, %s", (name, scenario) => {
  it("pass every day with the favors left after the other work, by 17:00", () => {
    const week = playWeek(load(name, scenario), 7, SILENT);
    const short = week.days.flatMap((d, day) =>
      d.passed
        ? []
        : [
            `${WEEK[day]!} ${d.goals.map((g) => `${g.label} ${String(g.value)}/${String(g.target)}`).join(", ")}`,
          ],
    );
    expect(short).toEqual([]);
  });
});

describe("a favor", () => {
  const world = (): World => load("two-names", "one-year-on");

  it("is not offered before today's other goals are done", () => {
    const g = new Playtest(world(), { seed: 7 });
    const offered = () => g.run.files.setup.npcPlacements.some((c) => g.run.view(c.id)?.favor);
    expect(offered()).toBe(false);
  });

  it("pays fixed Reputation and the giver's capital, and can be asked for again", () => {
    const g = new Playtest(world(), { seed: 7 });
    g.skipTo(4, 9 * 60);
    // As after Friday's other goals, which this test does not play.
    Object.assign(g.run, { otherGoalsDone: () => true });
    const sade = g.run.files.setup.npcPlacements.find((c) => c.personId === "sade")!;
    const before = { reputation: g.run.reputation, skill: g.run.social.skill };
    expect(g.walkToNpc(sade.id)).toBe(true);
    const offer = g.run.view(sade.id)!.favor!;
    g.accept(offer.id);
    expect(g.run.view(sade.id)!.favor, "one at a time").toBeUndefined();
    const act = offer.task.activity as { pickupKey: string };
    const item = g.run.files.setup.objectBindings.find((b) => b.key === act.pickupKey)!;
    g.walkToPickup(item.placementId);
    g.pickUp(item.placementId);
    g.walkToNpc(sade.id);
    g.run.turnIn(sade.id);
    expect(g.run.reputation).toBe(before.reputation + 5);
    expect(g.run.social.skill).toBe(before.skill + 6);
  });

  it("is auto play's last resort, once there is nothing else to do", () => {
    const g = new Playtest(world(), { seed: 7 });
    const step = nextStep(g.run, { reachable: reachability(world())(g.run) });
    expect(JSON.stringify(step)).not.toContain("favor/");
  });
});
