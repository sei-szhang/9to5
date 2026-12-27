/** The Millwheel Bakery (docs/world-designs/story/millwheel-bakery.md): all three weeks, played. */
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPackage, type World } from "../../src/workweek";
import { PLAYERS } from "../../tools/difficulty/players";
import { playWeek } from "../../tools/difficulty/week";
import { autoPlay } from "../helpers/autoplay";
import { Playtest } from "../helpers/playtest";

const DIR = "content/story/millwheel-bakery/";
const SCENARIOS = ["fair-week", "runaway-starter", "three-weddings"] as const;
const CHARACTERS = ["robin", "tamsin", "jory", "wren"];
const ALL_DAYS = [true, true, true];
/** Auto play answers for Monday to Friday; a day after the week asks nothing. */
const WEEKDAYS = [...ALL_DAYS, true, true];
const perfect = PLAYERS.find((p) => p.id === "perfect")!;

function mill(scenarioId: string, characterId = "robin"): World {
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "millwheel-bakery.world",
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

/** Every task the scenario offers: by mail and by a person. */
function offered(world: World): number {
  const { files } = world;
  let n = 0;
  for (const day of files.playerSchedule.days)
    for (const e of day.emails) n += e.offers?.length ?? 0;
  // Each meeting has one quiz step, which counts as a task.
  for (const day of files.playerSchedule.days) n += day.meetingCandidates.length;
  for (const person of files.setup.npcPlacements)
    n += person.days.filter((d) => d.offer?.type === "task").length;
  return n;
}

describe.each(SCENARIOS)("The Millwheel Bakery, %s", (scenario) => {
  it.each(CHARACTERS)("can be passed every day as %s", (character) => {
    expect(autoPlay(mill(scenario, character)).passed).toEqual(WEEKDAYS);
  });

  it("has time for every task in the week", () => {
    const world = mill(scenario);
    const week = playWeek(world, 7, perfect, true);
    expect(week.days.map((d) => d.passed)).toEqual(ALL_DAYS);
    expect(week.days.reduce((sum, d) => sum + d.tasks, 0)).toBe(offered(world));
  });
});

describe("The Millwheel Bakery's building", () => {
  it("has its order board, never a computer", () => {
    for (const file of ["lib/schedule-bank.json", "lib/task-bank.json", "cfg/scenarios.json"])
      expect(readFileSync(DIR + file, "utf8"), file).not.toMatch(
        /computer|\bdesktop\b|\binbox\b(?!-)/i,
      );
  });

  it("lets a new player reach the order board and keeps them until they meet Hettie", () => {
    const g = new Playtest(mill("fair-week"));
    expect(g.walkToRoom("f1-floor", "f1-hall")).toBe(false);
    expect(g.walkToComputer()).toBe(true);
    g.useComputer();
    g.accept("mon-a-meet-hettie");
    expect(g.walkToRoom("f1-floor", "f1-hall")).toBe(true);
  });

  it("climbs the spiral stair to every slice", () => {
    const g = new Playtest(mill("runaway-starter"));
    g.walkToComputer();
    g.useComputer();
    g.accept("mon-b-crock");
    for (const room of ["mixing", "icing", "office", "tasting"])
      expect(g.walkToRoom("f2-floor", `f2-${room}`), room).toBe(true);
    for (const room of ["loft", "gallery"])
      expect(g.walkToRoom("f3-floor", `f3-${room}`), room).toBe(true);
  });

  it("hides every margin note where it can be picked up", () => {
    const g = new Playtest(mill("runaway-starter"));
    const items = g.run.files.collectibles?.sets[0]?.items ?? [];
    expect(items).toHaveLength(8);
    g.walkToComputer();
    g.useComputer();
    g.accept("mon-b-crock");
    for (const item of items) expect(g.takeCollectible(item.id)?.first, item.id).toBe(true);
  });

  it.each(["big-berta", "round-board", "order-spike", "old-scales"])("has a game at %s", (id) => {
    const g = new Playtest(mill("runaway-starter"));
    g.walkToComputer();
    g.useComputer();
    g.accept("mon-b-crock");
    expect(g.walkToPickup(id)).toBe(true);
    expect(g.useObject(id)).toBeDefined();
  });
});
