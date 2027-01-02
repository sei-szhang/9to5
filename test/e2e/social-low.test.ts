/**
 * Low social goals (SCR-2340): a color to be at or below a value by the end of a day, with favors,
 * hints and Social Butterfly working downwards on it.
 */
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hintedStakes, loadPackage, lowAxes, type PerkId, type World } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";

const DIR = "content/story/capeside/";

/** Capeside's third week, which asks for Skill to be low. */
function intern(perks: readonly PerkId[] = []): World {
  const result = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "capeside.world",
    {
      asset: (p) => (existsSync(DIR + p) ? new Uint8Array(readFileSync(DIR + p)) : undefined),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
      scenarioId: "villains-intern",
    },
  );
  if (!result.world || result.problems.length > 0) throw new Error(JSON.stringify(result.problems));
  return { ...result.world, scenario: { ...result.world.scenario!, perks } };
}

const nan = (g: Playtest): string =>
  g.run.files.setup.npcPlacements.find((c) => c.personId === "nan")!.id;

/** Answers Nan's social questions, each time with the answer that has the biggest stake down. */
function answerDown(g: Playtest, id: string): void {
  while (g.run.socialQuestion(id)) {
    const stakes = g.run.socialAnswerStakes(id)!;
    g.run.testSocial(id, stakes.indexOf(Math.min(...stakes)));
  }
}

describe("a low social goal", () => {
  it("is met at or below its value, and shown as a most-at bar", () => {
    const g = new Playtest(intern(), { seed: 7 });
    expect([...lowAxes(g.run.scenarioRules)]).toEqual(["skill"]);
    g.skipTo(2, 9 * 60);
    const goal = () => g.run.dayReport(2)!.goals.find((x) => x.text.includes("Skill"))!;
    expect(goal().text).toBe("End the day with Skill -8 or lower (clueless)");
    expect(goal().meter).toMatchObject({ target: -8, atMost: true });
    expect(goal().met).toBe(false);
  });

  it("has a sure way: a favor that takes the color down and pays Reputation", () => {
    const g = new Playtest(intern(), { seed: 7 });
    g.skipTo(4, 9 * 60);
    // As after Friday's other goals, which this test does not play.
    Object.assign(g.run, { otherGoalsDone: () => true });
    const id = nan(g);
    // The same person may have their other favor first, for Reputation or their other color.
    const low = g.run.files.taskBank.tasks.find((t) => t.id === "favor-low-nan")!;
    expect(low.reward.capital).toBe(6);
    const skill = g.run.social.skill;
    expect(g.walkToNpc(id)).toBe(true);
    const offer = g.run.view(id)!.favor!;
    expect(offer.task.id).toBe("favor-low-nan");
    g.accept(offer.id);
    const act = offer.task.activity as { pickupKey: string };
    const item = g.run.files.setup.objectBindings.find((b) => b.key === act.pickupKey)!;
    g.walkToPickup(item.placementId);
    g.pickUp(item.placementId);
    g.walkToNpc(id);
    g.run.turnIn(id);
    expect(g.run.social.skill).toBe(skill - 6);
  });

  it("turns a hint round: the biggest gain becomes a loss", () => {
    expect(hintedStakes([3, -8, 6], true)).toEqual([3, -8, -6]);
    expect(hintedStakes([-3, -8, -6], true)).toEqual([-3, -8, -6]);
  });

  it("keeps Social Butterfly from raising the color, not from lowering it", () => {
    const g = new Playtest(intern(["projecting-voice"]), { seed: 7 });
    const id = nan(g);
    expect(g.walkToNpc(id)).toBe(true);
    expect(g.run.socialAnswerStakes(id)!.every((n) => n <= 0)).toBe(true);
    answerDown(g, id);
    expect(g.run.social.skill).toBeLessThanOrEqual(0);
    // A color the week does not ask to be low still never drops.
    expect(g.run.social.rules).toBeGreaterThanOrEqual(0);
  });
});
