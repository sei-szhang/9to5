/** Skyport Nine (docs/world-designs/story/skyport-nine.md): all three weeks, played. */
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SIM_CONFIG } from "../../src/sim/config";
import { loadPackage, maxPp, type PerkId, type World } from "../../src/workweek";
import { PLAYERS } from "../../tools/difficulty/players";
import { playWeek } from "../../tools/difficulty/week";
import { autoPlay } from "../helpers/autoplay";
import { Playtest } from "../helpers/playtest";

const DIR = "content/story/skyport-nine/";
const SCENARIOS = ["festival-rush", "lost-luggage", "mayors-flight"] as const;
const CHARACTERS = ["ari", "mika", "nika", "rafi"];
const ALL_DAYS = [true, true, true, true, true];
const perfect = PLAYERS.find((p) => p.id === "perfect")!;
/** A perk set that reaches every five o'clock courier of the hard week. */
const COURIER_PERKS: readonly PerkId[] = ["brisk-walk", "back-to-work", "room-hop"];

const withPerks = (world: World, perks: readonly PerkId[]): World => ({
  ...world,
  scenario: { ...world.scenario!, perks },
});

function skyport(scenarioId: string, characterId = "ari"): World {
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "skyport-nine.world",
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

/**
 * The world with every ending paying as the best one does. Completion counts that ending, and the
 * automated player does not choose for it.
 */
function anyEnding(world: World): World {
  const endings = world.files.endings!;
  const best = Math.max(...endings.headlines.map((h) => h.ppMultiplier ?? 1));
  const headlines = endings.headlines.map((h) => ({ ...h, ppMultiplier: best }));
  return { ...world, files: { ...world.files, endings: { ...endings, headlines } } };
}

describe.each(SCENARIOS)("Skyport Nine, %s", (scenario) => {
  it.each(CHARACTERS)("can be passed every day as %s", (character) => {
    expect(autoPlay(skyport(scenario, character)).passed).toEqual(ALL_DAYS);
  });

  it("has time for every task and meeting in the week", () => {
    const world = withPerks(skyport(scenario), COURIER_PERKS);
    const week = playWeek(anyEnding(world), 7, perfect, true);
    expect(week.days.map((d) => d.passed)).toEqual(ALL_DAYS);
    expect(week.total).toBeGreaterThanOrEqual(maxPp(world.files, world.scenario!));
  });
});

describe.each(SCENARIOS)("Skyport Nine's couriers, %s", (hard) => {
  it("are needed for all of the week", () => {
    const world = skyport(hard);
    const week = playWeek(world, 7, perfect, true);
    expect(week.days.map((d) => d.passed)).toEqual(ALL_DAYS);
    expect(week.total).toBeLessThan(maxPp(world.files, world.scenario!));
  });

  // Without perks, not even a player who runs and is already at the drafting table makes it.
  it("are each too far to run in the time there is", () => {
    const { files } = skyport(hard);
    const couriers = files.playerSchedule.days.flatMap((d) =>
      d.emails.filter((e) => e.offers?.some((o) => o.taskId.includes("-courier-"))),
    );
    expect(couriers).toHaveLength(5);
    for (const mail of couriers) {
      const task = files.taskBank.tasks.find((t) => t.id === mail.offers![0]!.taskId)!;
      if (task.activity.type !== "fetch") throw new Error(task.id);
      const { pickupKey, recipientKey } = task.activity;
      // The whole way walked from the hotline: stairs and lift included.
      const run = new Playtest(skyport(hard));
      const from = run.sim.gameSeconds;
      expect(run.walkToComputer()).toBe(true);
      expect(run.walkToPickup(pickupKey), task.id).toBe(true);
      expect(run.walkToNpc(`${recipientKey}-at-work`), task.id).toBe(true);
      // Game minutes from the mail to 17:00, at 6 real minutes to the 480 minute day.
      const [hours, minutes] = mail.at.split(":").map(Number);
      const seconds = (17 * 60 - (hours! * 60 + minutes!)) * ((6 * 60) / 480);
      const hurried = (run.sim.gameSeconds - from) * (SIM_CONFIG.walkSpeed / SIM_CONFIG.hurrySpeed);
      expect(hurried, task.id).toBeGreaterThan(seconds);
    }
  });
});

describe("Skyport Nine's building", () => {
  it("has its pylon, never a computer", () => {
    for (const file of ["lib/schedule-bank.json", "lib/task-bank.json", "cfg/scenarios.json"])
      expect(readFileSync(DIR + file, "utf8"), file).not.toMatch(
        /computer|\bdesktop\b|\binbox\b(?!-)/i,
      );
  });

  it("hides every boarding stub where it can be picked up", () => {
    const g = new Playtest(skyport("lost-luggage"));
    const items = g.run.files.collectibles?.sets[0]?.items ?? [];
    expect(items).toHaveLength(8);
    for (const item of items) {
      expect(g.takeCollectible(item.id)?.first, item.id).toBe(true);
    }
  });

  it.each(["charging-bay", "belt-planner", "lounge-snacks", "manifest-terminal"])(
    "has a game at the %s",
    (id) => {
      const g = new Playtest(skyport("lost-luggage"));
      expect(g.walkToPickup(id)).toBe(true);
      expect(g.useObject(id)).toBeDefined();
    },
  );
});
