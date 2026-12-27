/** Two Names on the Door (docs/world-designs/story/two-names.md): all three weeks, played. */
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SIM_CONFIG } from "../../src/sim/config";
import { loadPackage, maxPp, type PerkId, type World } from "../../src/workweek";
import { PLAYERS } from "../../tools/difficulty/players";
import { playWeek } from "../../tools/difficulty/week";
import { autoPlay } from "../helpers/autoplay";
import { Playtest } from "../helpers/playtest";

const DIR = "content/story/two-names/";
const SCENARIOS = ["two-kitchens", "first-project", "one-year-on"] as const;
const CHARACTERS = ["noa", "priya", "marek", "dee"];
const ALL_DAYS = [true, true, true, true, true];
const perfect = PLAYERS.find((p) => p.id === "perfect")!;
/** A perk set that reaches every five o'clock courier of the hard week. */
const COURIER_PERKS: readonly PerkId[] = ["brisk-walk", "back-to-work", "room-hop"];

const withPerks = (world: World, perks: readonly PerkId[]): World => ({
  ...world,
  scenario: { ...world.scenario!, perks },
});

function twoNames(scenarioId: string, characterId = "noa"): World {
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "two-names.world",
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

/** Every task the scenario offers: by mail, by a person and in its meetings. */
function offered(world: World): number {
  const { files } = world;
  const meetings = new Map(files.scheduleBank.meetings.map((m) => [m.id, m.taskIds.length]));
  let n = 0;
  for (const day of files.playerSchedule.days) {
    for (const e of day.emails) n += e.offers?.length ?? 0;
    for (const m of day.meetingCandidates) n += meetings.get(m.meetingId) ?? 0;
  }
  for (const person of files.setup.npcPlacements)
    n += person.days.filter((d) => d.offer?.type === "task").length;
  return n;
}

describe.each(SCENARIOS)("Two Names on the Door, %s", (scenario) => {
  it.each(CHARACTERS)("can be passed every day as %s", (character) => {
    expect(autoPlay(twoNames(scenario, character)).passed).toEqual(ALL_DAYS);
  });

  it("has time for every task and meeting in the week", () => {
    const hard = scenario === "one-year-on";
    const world = withPerks(twoNames(scenario), hard ? COURIER_PERKS : []);
    const week = playWeek(world, 7, perfect, true);
    expect(week.days.map((d) => d.passed)).toEqual(ALL_DAYS);
    expect(week.total).toBeGreaterThanOrEqual(maxPp(world.files, world.scenario!));
    if (!hard) expect(week.days.reduce((sum, d) => sum + d.tasks, 0)).toBe(offered(world));
  });
});

describe("Two Names on the Door's five o'clock couriers", () => {
  it("need perks for all of the hard week", () => {
    const world = twoNames("one-year-on");
    const week = playWeek(world, 7, perfect, true);
    expect(week.days.map((d) => d.passed)).toEqual(ALL_DAYS);
    expect(week.total).toBeLessThan(maxPp(world.files, world.scenario!));
  });

  // Without perks, not even a player who runs and is already at the drafting table makes it.
  it("are each too far to run in the time there is", () => {
    const g = new Playtest(twoNames("one-year-on"));
    const { files } = g.run;
    const couriers = files.playerSchedule.days.flatMap((d) =>
      d.emails.filter((e) => e.offers?.some((o) => o.taskId.startsWith("y-courier-"))),
    );
    expect(couriers).toHaveLength(5);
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

describe("Two Names on the Door's building", () => {
  it("has its drafting table, never a computer", () => {
    for (const file of ["lib/schedule-bank.json", "lib/task-bank.json", "cfg/scenarios.json"])
      expect(readFileSync(DIR + file, "utf8"), file).not.toMatch(
        /computer|\bdesktop\b|\binbox\b(?!-)/i,
      );
  });

  it("lets a new player reach the drafting table and keeps them until Ambrose's note", () => {
    const g = new Playtest(twoNames("two-kitchens"));
    expect(g.walkToRoom("f1-floor", "f1-gallery")).toBe(false);
    expect(g.walkToComputer()).toBe(true);
    g.useComputer();
    g.accept("mon-k-meet-ambrose");
    expect(g.walkToRoom("f1-floor", "f1-commons")).toBe(true);
  });

  it("hides every first sketch where it can be picked up", () => {
    const g = new Playtest(twoNames("first-project"));
    const items = g.run.files.collectibles?.sets[0]?.items ?? [];
    expect(items).toHaveLength(8);
    for (const item of items) {
      expect(g.takeCollectible(item.id)?.first, item.id).toBe(true);
    }
  });

  it.each(["plan-chest", "shared-printer", "sticky-wall"])("has a game at the %s", (id) => {
    const g = new Playtest(twoNames("first-project"));
    expect(g.walkToPickup(id)).toBe(true);
    expect(g.useObject(id)).toBeDefined();
  });
});
