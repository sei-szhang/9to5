import { describe, expect, it } from "vitest";
import { activePerks, offeredPerks, type PerkId } from "../../src/workweek";
import {
  buyPerk,
  emptyProgress,
  ownedPerks,
  parseProgress,
  recordBonus,
  recordDay,
  refundAllPerks,
  refundPerk,
  resetScores,
  toggleEquip,
} from "../../src/app/scenarios/progress";
import { Playtest } from "../helpers/playtest";
import { testScenario } from "../helpers/test-scenario";

const scenario = testScenario("test-perks");

/** The test scenario played with `perks` equipped. */
const withPerks = (...perks: PerkId[]): Playtest => {
  const played = { ...scenario.variant!, perks };
  return new Playtest({ ...scenario, variant: played }, { seed: 3 });
};

describe("Test: Perks", () => {
  it("banks enough on the first morning to buy a perk of every tier", () => {
    const g = new Playtest(scenario, { seed: 3 });
    expect(g.walkToComputer()).toBe(true);
    for (const m of g.useComputer() ?? []) g.run.markRead(m.id);
    expect(g.accept("mon-shelf-check")).toBeTruthy();
    expect(g.walkToPickup("break-shelf")).toBe(true);
    g.answerTrivia(g.tasks("active")[0]!.id, true);
    expect(g.run.ep).toBeGreaterThanOrEqual(400);

    const offered = offeredPerks(scenario.files.perks);
    let p = recordDay(emptyProgress(), {
      variant: "alice",
      pp: 1,
      dayEp: g.run.ep,
      at: "2026-12-23T00:00:00Z",
      day: 1,
    });
    for (const id of ["first-impression", "quick-recharge", "thick-skin"]) {
      p = buyPerk(p, id, offered.find((x) => x.id === id)!.cost);
      const tier = offered.find((x) => x.id === id)!.tier;
      p = toggleEquip(
        p,
        id,
        offered.filter((x) => x.tier === tier).map((x) => x.id),
      );
    }
    expect(p.ep).toBe(g.run.ep - 175);
    expect(parseProgress(JSON.stringify(p))).toEqual(p);
    expect(activePerks(scenario.files.perks, ownedPerks(p), p.perks!.equipped)).toEqual([
      "quick-recharge",
      "first-impression",
      "thick-skin",
    ]);
    // Refunds give back what was paid; the data wipe takes perks too.
    expect(refundPerk(p, "thick-skin").ep).toBe(p.ep + 100);
    expect(refundAllPerks(p)).toMatchObject({ ep: g.run.ep });
    expect(refundAllPerks(p).perks).toBeUndefined();
    expect(resetScores(p).perks).toBeUndefined();
  });

  it("equips one perk per tier, and only owned ones count", () => {
    let p = { ...emptyProgress(), ep: 100 };
    p = buyPerk(p, "grace-period", 25);
    p = buyPerk(p, "first-impression", 25);
    p = toggleEquip(p, "grace-period", ["grace-period", "first-impression"]);
    p = toggleEquip(p, "first-impression", ["grace-period", "first-impression"]);
    expect(p.perks?.equipped).toEqual(["first-impression"]);
    expect(activePerks(scenario.files.perks, ownedPerks(p), ["thick-skin"])).toEqual([]);
    const off = { ...scenario.files.perks!, enabled: false };
    expect(activePerks(off, new Set(), [])).toEqual([]);
    expect(activePerks({ ...off, all: "enabled" }, new Set(), [])).toHaveLength(8);
  });

  it("banks a finished week's bonus only above the best one", () => {
    const once = recordBonus(emptyProgress(), "alice", 80);
    expect(once.ep).toBe(80);
    expect(recordBonus(once, "alice", 60).ep).toBe(80);
    expect(recordBonus(once, "alice", 90).ep).toBe(90);
  });

  it("changes the run as each perk says", () => {
    const plain = withPerks().run;
    expect(withPerks("first-impression").run.reputation).toBe(plain.reputation + 10);
    expect(withPerks("networker").run.socialCap).toBe(plain.socialCap + 1);
    expect(withPerks("quick-recharge").run.helpCooldownMinutes).toBe(plain.helpCooldownMinutes / 2);

    const two = withPerks("two-in-the-tank").run;
    expect(two.useHint()).toBe(true);
    expect(two.help).toMatchObject({ ready: true, charges: 1 });
    expect(two.useHint()).toBe(true);
    expect(two.help).toMatchObject({ ready: false, minutesLeft: two.helpCooldownMinutes });
  });

  it("grays quiz answers and keeps the right one", () => {
    const run = (...perks: PerkId[]) => {
      const g = withPerks(...perks);
      g.walkToComputer();
      g.useComputer();
      g.accept("mon-shelf-check");
      g.walkToPickup("break-shelf");
      const a = g.tasks("active")[0]!;
      const q = a.trivia!.questions[0]!;
      const gray = () => a.trivia!.eliminated[q.id] ?? [];
      const before = gray().length;
      g.run.helpTrivia(a.id);
      expect(gray()).not.toContain(q.correctChoiceId);
      return [before, gray().length];
    };
    expect(run()).toEqual([0, 2]);
    expect(run("process-of-elimination")).toEqual([1, 3]);
    expect(run("better-hints")).toEqual([0, 3]);
    expect(run("process-of-elimination", "better-hints")).toEqual([1, 4]);
  });

  it("moves deadlines no later than 17:00", () => {
    const g = withPerks("grace-period");
    g.walkToComputer();
    g.useComputer();
    g.accept("mon-shelf-check");
    expect(g.tasks("active")[0]!.offer.deadline.at).toBe("17:00");
  });
});
