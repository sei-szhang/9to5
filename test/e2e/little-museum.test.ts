/** The Little Museum (docs/world-designs/story/little-museum.md): all three weeks, played. */
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPackage, type World } from "../../src/workweek";
import { PLAYERS } from "../../tools/difficulty/players";
import { playWeek } from "../../tools/difficulty/week";
import { autoPlay } from "../helpers/autoplay";
import { Playtest } from "../helpers/playtest";

const DIR = "content/story/little-museum/";
const SCENARIOS = ["dinosaur-room", "borrowed-collection", "shuffled-labels"] as const;
const CHARACTERS = ["alex", "sunny", "ingrid", "theo"];
const ALL_DAYS = [true, true, true, true, true];
const perfect = PLAYERS.find((p) => p.id === "perfect")!;

function museum(scenarioId: string, characterId = "alex"): World {
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "little-museum.world",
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

describe.each(SCENARIOS)("The Little Museum, %s", (scenario) => {
  it.each(CHARACTERS)("can be passed every day as %s", (character) => {
    expect(autoPlay(museum(scenario, character)).passed).toEqual(ALL_DAYS);
  });

  it("has time for every task and meeting in the week", () => {
    const world = museum(scenario);
    const week = playWeek(world, 7, perfect, true);
    expect(week.days.map((d) => d.passed)).toEqual(ALL_DAYS);
    expect(week.days.reduce((sum, d) => sum + d.tasks, 0)).toBe(offered(world));
  });
});

describe("The Little Museum's building", () => {
  it("has its catalogue desk, never a computer", () => {
    for (const file of ["lib/schedule-bank.json", "lib/task-bank.json", "cfg/scenarios.json"])
      expect(readFileSync(DIR + file, "utf8"), file).not.toMatch(
        /computer|\bdesktop\b|\binbox\b(?!-)/i,
      );
  });

  it("lets a new player work from the catalogue desk and opens the workshop with Dov", () => {
    const g = new Playtest(museum("dinosaur-room"));
    expect(g.walkToRoom("f1-floor", "f1-workshop")).toBe(false);
    expect(g.walkToComputer()).toBe(true);
    g.useComputer();
    g.accept("mon-d-meet-dov");
    expect(g.walkToRoom("f1-floor", "f1-workshop")).toBe(true);
  });

  it("hides every ticket stub where it can be picked up", () => {
    const g = new Playtest(museum("borrowed-collection"));
    g.walkToComputer();
    g.useComputer();
    g.accept("mon-b-mail");
    const items = g.run.files.collectibles?.sets[0]?.items ?? [];
    expect(items).toHaveLength(8);
    for (const item of items) {
      expect(g.takeCollectible(item.id)?.first, item.id).toBe(true);
    }
  });

  it.each(["label-press", "crate-puzzle", "drawer-cabinet", "lighting-board"])(
    "has a game at the %s",
    (id) => {
      // Ep. 3 leaves the loading dock, with the crate puzzle, open from the start.
      const g = new Playtest(museum("shuffled-labels"));
      expect(g.walkToPickup(id)).toBe(true);
      expect(g.useObject(id)).toBeDefined();
    },
  );
});
