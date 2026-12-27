/** Two Names on the Door (docs/world-designs/story/two-names.md): all three weeks, played. */
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPackage, type World } from "../../src/workweek";
import { PLAYERS } from "../../tools/difficulty/players";
import { playWeek } from "../../tools/difficulty/week";
import { autoPlay } from "../helpers/autoplay";
import { Playtest } from "../helpers/playtest";

const DIR = "content/story/two-names/";
const SCENARIOS = ["two-kitchens", "first-project", "one-year-on"] as const;
const CHARACTERS = ["noa", "priya", "marek", "dee"];
const ALL_DAYS = [true, true, true, true, true];
const perfect = PLAYERS.find((p) => p.id === "perfect")!;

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
    const world = twoNames(scenario);
    const week = playWeek(world, 7, perfect, true);
    expect(week.days.map((d) => d.passed)).toEqual(ALL_DAYS);
    expect(week.days.reduce((sum, d) => sum + d.tasks, 0)).toBe(offered(world));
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
