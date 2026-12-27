/** Bitmap Basement (docs/world-designs/story/bitmap-basement.md): all three weeks, played. */
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SIM_CONFIG } from "../../src/sim/config";
import { loadPackage, maxPp, type PerkId, type World } from "../../src/workweek";
import { PLAYERS } from "../../tools/difficulty/players";
import { playWeek } from "../../tools/difficulty/week";
import { autoPlay } from "../helpers/autoplay";
import { Playtest } from "../helpers/playtest";

const DIR = "content/story/bitmap-basement/";
const SCENARIOS = ["going-gold", "box-art-war", "cursed-cartridge"] as const;
const CHARACTERS = ["kim", "devi", "ollie", "max"];
const ALL_DAYS = [true, true, true, true];
/** Auto play reports all five weekdays; a day the world does not have counts as passed. */
const ALL_WEEKDAYS = [...ALL_DAYS, true];
const perfect = PLAYERS.find((p) => p.id === "perfect")!;
/** A perk set that reaches every five o'clock courier of the hard week. */
const COURIER_PERKS: readonly PerkId[] = ["brisk-walk", "remote-work", "room-hop"];

const withPerks = (world: World, perks: readonly PerkId[]): World => ({
  ...world,
  scenario: { ...world.scenario!, perks },
});

function basement(scenarioId: string, characterId = "kim"): World {
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "bitmap-basement.world",
    {
      asset: (p) => (existsSync(DIR + p) ? new Uint8Array(readFileSync(DIR + p)) : undefined),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
      scenarioId,
      characterId,
    },
  );
  if (!load.world || load.problems.length > 0) throw new Error(JSON.stringify(load.problems));
  return load.world;
}

describe.each(SCENARIOS)("Bitmap Basement, %s", (scenario) => {
  it.each(CHARACTERS)("can be passed every day as %s", (character) => {
    expect(autoPlay(basement(scenario, character)).passed).toEqual(ALL_WEEKDAYS);
  });

  /** The week's points under its best ending: auto play does not aim for one. */
  const best = (world: World, week: { pp: number; reputation: number }): number =>
    (week.pp + week.reputation) *
    Math.max(...world.files.endings!.headlines.map((h) => h.ppMultiplier ?? 1));

  it("has time for every task and meeting in the week", () => {
    const world = withPerks(basement(scenario), COURIER_PERKS);
    const week = playWeek(world, 7, perfect, true);
    expect(week.days.map((d) => d.passed)).toEqual(ALL_DAYS);
    expect(best(world, week)).toBeGreaterThanOrEqual(maxPp(world.files, world.scenario!));
  });

  it("needs perks for all of the week", () => {
    const world = basement(scenario);
    const week = playWeek(world, 7, perfect, true);
    expect(week.days.map((d) => d.passed)).toEqual(ALL_DAYS);
    expect(best(world, week)).toBeLessThan(maxPp(world.files, world.scenario!));
  });

  // Without perks, not even a player who runs and is already at the terminal makes it.
  it("has couriers that are each too far to run in the time there is", () => {
    const g = new Playtest(basement(scenario));
    const { files } = g.run;
    const couriers = files.playerSchedule.days.flatMap((d) =>
      d.emails.filter((e) => e.offers?.some((o) => o.taskId.includes("-courier-"))),
    );
    expect(couriers).toHaveLength(4);
    for (const mail of couriers) {
      const task = files.taskBank.tasks.find((t) => t.id === mail.offers![0]!.taskId)!;
      if (task.activity.type !== "fetch") throw new Error(task.id);
      const { pickupKey, recipientKey } = task.activity;
      const item = g.scene.pickups.find((x) => x.id === pickupKey)!;
      const person = g.scene.spots.find((x) => x.id === `${recipientKey}-at-work`)!;
      const at = (position: typeof item.position): void => {
        g.sim.respawn({ ...g.scene.spawn, position });
      };
      at(g.scene.spawn.position);
      const there = g.distanceTo(item.position);
      at(item.position);
      const back = g.distanceTo(person.approach);
      // Game minutes from the mail to 17:00, at 6 real minutes to the 480 minute day.
      const [hours, minutes] = mail.at.split(":").map(Number);
      const seconds = (17 * 60 - (hours! * 60 + minutes!)) * ((6 * 60) / 480);
      // A few meters less than the way: both ends can be used from a short distance.
      expect(there + back - 5, task.id).toBeGreaterThan(seconds * SIM_CONFIG.hurrySpeed);
    }
  });
});

describe("Bitmap Basement's building", () => {
  /** A run whose player has accepted the first mail, which opens the front desk's door. */
  const outside = (scenario: string, taskId: string): Playtest => {
    const g = new Playtest(basement(scenario));
    g.walkToComputer();
    g.useComputer();
    g.accept(`mon-${taskId}`);
    return g;
  };

  it("has its terminal, never a computer", () => {
    for (const file of ["lib/schedule-bank.json", "lib/task-bank.json", "cfg/scenarios.json"])
      expect(readFileSync(DIR + file, "utf8"), file).not.toMatch(
        /computer|\bdesktop\b|\binbox\b(?!-)/i,
      );
  });

  it("lets a new player reach the terminal and keeps them until the bug mail", () => {
    const g = new Playtest(basement("going-gold"));
    expect(g.walkToRoom("f2-floor", "f2-north")).toBe(false);
    expect(g.walkToComputer()).toBe(true);
    g.useComputer();
    g.accept("mon-g-bug-mail");
    expect(g.walkToRoom("f2-floor", "f2-north")).toBe(true);
  });

  it("hides every lost sprite where it can be picked up", () => {
    const g = outside("box-art-war", "b-hear-nova");
    // The vault opens at 11:00.
    g.wait(130);
    const items = g.run.files.collectibles?.sets[0]?.items ?? [];
    expect(items).toHaveLength(8);
    for (const item of items) {
      expect(g.takeCollectible(item.id)?.first, item.id).toBe(true);
    }
  });

  it.each(["arcade-old", "dot-printer", "tape-rack", "patch-panel"])(
    "has a game at the %s",
    (id) => {
      const g = outside("box-art-war", "b-hear-nova");
      expect(g.walkToPickup(id)).toBe(true);
      expect(g.useObject(id)).toBeDefined();
    },
  );
});
