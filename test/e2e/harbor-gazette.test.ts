/** The Harbor Gazette (docs/world-designs/story/harbor-gazette.md): all three weeks, played. */
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SIM_CONFIG } from "../../src/sim/config";
import { loadPackage, maxPp, type PerkId, type World } from "../../src/workweek";
import { PLAYERS } from "../../tools/difficulty/players";
import { playWeek } from "../../tools/difficulty/week";
import { autoPlay } from "../helpers/autoplay";
import { Playtest } from "../helpers/playtest";

const DIR = "content/story/harbor-gazette/";
const SCENARIOS = ["stop-the-press", "extra-extra", "final-edition"] as const;
const CHARACTERS = ["frankie", "lou", "sasha", "cal"];
const ALL_DAYS = [true, true, true, true, true];
const perfect = PLAYERS.find((p) => p.id === "perfect")!;
/** A perk set that reaches enough of the five o'clock couriers for all of a week. */
const COURIER_PERKS: readonly PerkId[] = ["brisk-walk", "second-wind", "room-hop"];

/** Where the stairs are, on every floor. */
const PLAN = JSON.parse(readFileSync(`${DIR}bp/blueprint.json`, "utf8")) as {
  connectors: { stops: { at: [number, number] }[] }[];
};
const STAIRS = PLAN.connectors[0]!.stops[0]!.at;
interface Point {
  readonly floorId: string;
  readonly position: readonly [number, number];
}
const metres = (a: readonly [number, number], b: readonly [number, number]): number =>
  Math.hypot(a[0] - b[0], a[1] - b[1]);

const withPerks = (world: World, perks: readonly PerkId[]): World => ({
  ...world,
  scenario: { ...world.scenario!, perks },
});

function gazette(scenarioId: string, characterId = "noa"): World {
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "harbor-gazette.world",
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

describe.each(SCENARIOS)("The Harbor Gazette, %s", (scenario) => {
  it.each(CHARACTERS)("can be passed every day as %s", (character) => {
    expect(autoPlay(gazette(scenario, character)).passed).toEqual(ALL_DAYS);
  });

  it("has time for all of the week, with well-chosen perks", () => {
    const world = withPerks(gazette(scenario), COURIER_PERKS);
    const week = playWeek(world, 7, perfect, true);
    expect(week.days.map((d) => d.passed)).toEqual(ALL_DAYS);
    expect(week.total).toBeGreaterThanOrEqual(maxPp(world.files, world.scenario!));
    // At most one courier may go: there is more PP on offer than Completion asks for.
    expect(week.days.reduce((sum, d) => sum + d.tasks, 0)).toBeGreaterThanOrEqual(
      offered(world) - 1,
    );
  });
});

describe("The Harbor Gazette's five o'clock couriers", () => {
  it.each(SCENARIOS)("need perks for all of %s", (scenario) => {
    const world = gazette(scenario);
    const week = playWeek(world, 7, perfect, true);
    expect(week.days.map((d) => d.passed)).toEqual(ALL_DAYS);
    expect(week.total).toBeLessThan(maxPp(world.files, world.scenario!));
  });

  // Without perks, not even a player who runs and is already at the drafting table makes it.
  it.each(SCENARIOS)("are each too far to run in %s", (scenario) => {
    const g = new Playtest(gazette(scenario));
    const { files } = g.run;
    const couriers = files.playerSchedule.days.flatMap((d) =>
      d.emails.filter((e) => e.offers?.some((o) => o.taskId.includes("-courier-"))),
    );
    expect(couriers).toHaveLength(5);
    for (const mail of couriers) {
      const task = files.taskBank.tasks.find((t) => t.id === mail.offers![0]!.taskId)!;
      if (task.activity.type !== "fetch") throw new Error(task.id);
      const { pickupKey, recipientKey } = task.activity;
      const item = g.scene.pickups.find((x) => x.id === pickupKey)!;
      const person = g.scene.spots.find((x) => x.id === `${recipientKey}-at-work`)!;
      // Straight lines, by way of the stairs when the floor changes: the shortest the walk could be.
      const way = (from: Point, to: Point): number =>
        from.floorId === to.floorId
          ? metres(from.position, to.position)
          : metres(from.position, STAIRS) + metres(STAIRS, to.position);
      const start = { floorId: g.scene.spawn.floorId, position: g.scene.spawn.position };
      const there = way(start, item);
      const back = way(item, { floorId: person.floorId, position: person.approach });
      // Game minutes from the mail to 17:00, at 6 real minutes to the 480 minute day.
      const [hours, minutes] = mail.at.split(":").map(Number);
      const seconds = (17 * 60 - (hours! * 60 + minutes!)) * ((6 * 60) / 480);
      // A few meters less than the way: both ends can be used from a short distance.
      expect(there + back - 5, task.id).toBeGreaterThan(seconds * SIM_CONFIG.hurrySpeed);
    }
  });
});

describe("The Harbor Gazette's building", () => {
  it("has its copy desk, never a computer", () => {
    for (const file of ["lib/schedule-bank.json", "lib/task-bank.json", "cfg/scenarios.json"])
      expect(readFileSync(DIR + file, "utf8"), file).not.toMatch(
        /computer|\bdesktop\b|\binbox\b(?!-)/i,
      );
  });

  it("lets a new player reach the copy desk and keeps them until the draft is accepted", () => {
    const g = new Playtest(gazette("stop-the-press"));
    expect(g.walkToRoom("f1-floor", "f1-pressroom")).toBe(false);
    expect(g.walkToComputer()).toBe(true);
    g.useComputer();
    g.accept("mon-a-draft");
    expect(g.walkToRoom("f1-floor", "f1-pressroom")).toBe(true);
  });

  it("climbs the stairs to the newsroom and the morgue", () => {
    const g = new Playtest(gazette("extra-extra"));
    g.walkToComputer();
    g.useComputer();
    g.accept("mon-b-blog");
    for (const room of ["editor", "proof", "layout", "dark"])
      expect(g.walkToRoom("f2-floor", `f2-${room}`), room).toBe(true);
    for (const room of ["morgue", "cards", "maps", "publisher", "nook", "roof"])
      expect(g.walkToRoom("f3-floor", `f3-${room}`), room).toBe(true);
  });

  it("hides every lead block where it can be picked up", () => {
    const g = new Playtest(gazette("extra-extra"));
    const items = g.run.files.collectibles?.sets[0]?.items ?? [];
    expect(items).toHaveLength(8);
    g.walkToComputer();
    g.useComputer();
    g.accept("mon-b-blog");
    for (const item of items) expect(g.takeCollectible(item.id)?.first, item.id).toBe(true);
  });

  it.each(["news-typewriter", "type-shelf", "dark-bench"])("has a game at the %s", (id) => {
    const g = new Playtest(gazette("extra-extra"));
    g.walkToComputer();
    g.useComputer();
    g.accept("mon-b-blog");
    expect(g.walkToPickup(id)).toBe(true);
    expect(g.useObject(id)).toBeDefined();
  });
});
