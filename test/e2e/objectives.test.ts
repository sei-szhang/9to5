import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPackage, type World } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";
import { longer } from "../helpers/test-world";
import { paying } from "../helpers/paying";

const DIR = "content/tutorial/tutorial-objectives/";
const [MON, TUE] = [0, 1];

function load(scenarioId: string): World {
  const loaded = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "tutorial-objectives.world",
    {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
      scenarioId,
    },
  );
  if (!loaded.world) throw new Error(JSON.stringify(loaded.problems));
  return loaded.world;
}

const nia = load("nia");
const vic = load("vic");

/** Nia's Monday task: accept the mail offer and talk to Devon. */
function meetDevon(g: Playtest): void {
  g.walkToComputer();
  g.useComputer();
  expect(g.accept("mon-talk")?.status).toBe("active");
  g.walkToNpc("devon-at-office");
  expect(g.run.confirmTalk("mon-talk")).toBe(true);
}

describe("Tutorial: Objectives (SCR-531)", () => {
  it("starts each scenario with its own Reputation and social capital", () => {
    expect(new Playtest(nia).run.reputation).toBe(25);
    const v = new Playtest(vic).run;
    expect(v.reputation).toBe(75);
    expect(v.social).toEqual({
      skill: 40,
      vibe: -20,
      power: 35,
      rules: 15,
    });
  });

  it("passes a day whose goal is met, so the next morning is saved", () => {
    const g = new Playtest(nia);
    meetDevon(g);
    g.endDay();
    expect(g.run.dayReport(MON)).toMatchObject({ passed: true, met: 1, need: 1 });
    expect(g.saves.map((s) => s.day)).toEqual([TUE]);
  });

  it("fails a day whose goal is missed, shows current and target, and saves no next day", () => {
    const g = new Playtest(nia);
    g.endDay();
    const report = g.run.dayReport(MON);
    expect(report?.passed).toBe(false);
    expect(report?.goals[0]).toMatchObject({ current: "Not finished", target: "Finished" });
    expect(g.saves).toEqual([]);
  });

  it("sends the midday check-in only when behind", () => {
    const behind = new Playtest(nia);
    behind.skipTo(MON, 14 * 60);
    behind.wait(1);
    const texts = behind.notifications.map((n) => n.text);
    expect(texts.filter((t) => t.startsWith("Midday check-in"))).toHaveLength(1);
    const ahead = new Playtest(nia);
    meetDevon(ahead);
    ahead.skipTo(MON, 14 * 60);
    expect(ahead.notifications.some((n) => n.text.startsWith("Midday"))).toBe(false);
  });

  it("fails the day when a limit is broken, even by one dip in Reputation", () => {
    const g = new Playtest(vic);
    const snapshot = g.run.snapshot();
    g.run.restore({ ...snapshot, lowReputation: new Map([[MON, 40]]) });
    expect(g.run.dayReport(MON)?.limits[0]).toMatchObject({ met: false, current: "lowest 40" });
    expect(g.run.dayReport(MON)?.passed).toBe(false);
  });

  it("pays a bonus goal's EP once, on a passed day only", () => {
    const g = new Playtest(paying(nia));
    meetDevon(g);
    const snapshot = g.run.snapshot();
    const earned = { day: MON, ep: 0, pp: 10, source: "test" };
    g.run.restore({ ...snapshot, earnings: [...snapshot.earnings, earned] });
    const before = g.run.ep;
    expect(g.run.closeDay(MON)?.passed).toBe(true);
    g.run.closeDay(MON);
    expect(g.run.ep).toBe(before + 3);
  });

  it("carries part of the extra PP into the next day's goal", () => {
    // Nia's days with a third one added, so that Tuesday has a day to carry into.
    const tue = nia.scenario!.objectives!.find((d) => d.day === "tue")!;
    const wed = { ...tue, day: "wed" as const, goals: [{ kind: "pp" as const, min: 8 }] };
    const objectives = [...nia.scenario!.objectives!, wed];
    const g = new Playtest(longer({ ...nia, scenario: { ...nia.scenario!, objectives } }, 3));
    const snapshot = g.run.snapshot();
    // Monday has no PP goal, so nothing carries into Tuesday; Tuesday's extra carries into Wednesday.
    g.run.restore({
      ...snapshot,
      earnings: [
        { day: MON, ep: 0, pp: 30, source: "a" },
        { day: TUE, ep: 0, pp: 12, source: "b" },
      ],
    });
    expect(g.run.dayReport(TUE)?.carried).toBe(0);
    expect(g.run.dayReport(2)).toMatchObject({ carried: 3 });
    expect(g.run.dayReport(2)?.goals[0]?.target).toBe("5");
  });

  it("leaves a world without objectives as it was", () => {
    const load = loadPackage(
      (n) => JSON.parse(readFileSync(`content/tutorial/tutorial-epics/${n}`, "utf8")) as unknown,
      "tutorial-epics.world",
      {
        asset: (p) => new Uint8Array(readFileSync(`content/tutorial/tutorial-epics/${p}`)),
        now: "2000-01-01T00:00:00.000Z",
        appVersion: "test",
      },
    );
    if (!load.world) throw new Error("test-epics did not load");
    const g = new Playtest(longer(load.world));
    g.endDay();
    expect(g.run.dayReport(MON)).toBeUndefined();
    expect(g.saves.map((s) => s.day)).toEqual([TUE]);
  });
});
