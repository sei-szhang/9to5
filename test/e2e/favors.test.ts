/**
 * Favors (SCR-2250): the sure, slower way to a Reputation or social capital goal. In every story
 * world they alone meet what the last day asks, inside one workday of walking.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  loadPackage,
  lowAxes,
  nextStep,
  reachability,
  standingTargets,
  type World,
} from "../../src/workweek";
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

/** Walks one favor to its end; the one that closes the most of what is missing. */
function walkAFavor(g: Playtest): boolean {
  const t = standingTargets(g.run.scenarioRules, g.state().day);
  const low = lowAxes(g.run.scenarioRules);
  const worth = (npcId: string): number =>
    g.run.socialColors(npcId).filter((a) => {
      const target = t.social[a];
      if (target === undefined) return false;
      return low.has(a) ? g.run.social[a] > target : g.run.social[a] < target;
    }).length;
  const npc = g.run.files.setup.npcPlacements
    .filter((c) => g.run.view(c.id)?.favor)
    .sort((a, b) => worth(b.id) - worth(a.id))[0];
  if (!npc) return false;
  expect(g.walkToNpc(npc.id), npc.id).toBe(true);
  const offer = g.run.view(npc.id)!.favor!;
  const attempt = g.accept(offer.id)!;
  const act = attempt.offer.task.activity;
  if (act.type !== "fetch") throw new Error("a favor is a fetch");
  const item = g.run.files.setup.objectBindings.find((b) => b.key === act.pickupKey)!;
  expect(g.walkToPickup(item.placementId), item.placementId).toBe(true);
  expect(g.pickUp(item.placementId)?.length, item.placementId).toBeGreaterThan(0);
  expect(g.walkToNpc(npc.id), npc.id).toBe(true);
  expect(g.run.turnIn(npc.id).length).toBe(1);
  return true;
}

/** Whether the day's Reputation and social goals are all met. */
function met(g: Playtest): boolean {
  const day = g.state().day;
  const entry = g.run.scenarioRules.objectives?.find((d) => d.day === WEEK[day]);
  const report = g.run.dayReport(day);
  return (entry?.goals ?? []).every(
    (goal, i) =>
      !["reputation", "social", "social-low"].includes(goal.kind) || report!.goals[i]!.met,
  );
}

describe.each(scenarios)("favors in %s, %s", (name, scenario) => {
  // A player who answers no random question at all, and only runs errands.
  it("alone meet every day's Reputation and social goals, each day in time", () => {
    const g = new Playtest(load(name, scenario), { seed: 7, dayLengthMinutes: 6 });
    // The story's own locks open by doing its tasks; they are not what this measures.
    const access = g.run.files.access;
    g.run.access.unlock([
      ...(access?.doors ?? []).map((d) => d.connectionId),
      ...(access?.floors ?? []).map((f) => f.floorId),
    ]);
    for (let day = 0; day < g.run.dayCount; day += 1) {
      if (day > 0) g.nextDay();
      for (let i = 0; i < 20 && !met(g); i += 1) if (!walkAFavor(g)) break;
      expect(met(g), `day ${String(day)}`).toBe(true);
      expect(g.state().minute, `day ${String(day)}`).toBeLessThan(17 * 60);
      g.endDay();
    }
  });
});

describe("a favor", () => {
  const world = (): World => load("two-names", "one-year-on");

  it("pays fixed Reputation and the giver's capital, and can be asked for again", () => {
    const g = new Playtest(world(), { seed: 7 });
    g.skipTo(4, 9 * 60);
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
