/** Capeside (docs/world-designs/story/capeside.md): all three weeks, played. */
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SIM_CONFIG } from "../../src/sim/config";
import { loadPackage, maxPp, type PerkId, type World } from "../../src/workweek";
import { PLAYERS } from "../../tools/difficulty/players";
import { playWeek } from "../../tools/difficulty/week";
import { autoPlay } from "../helpers/autoplay";
import { Playtest } from "../helpers/playtest";

const DIR = "content/story/capeside/";
const SCENARIOS = ["gadget-monday", "secret-identities", "villains-intern"] as const;
const CHARACTERS = ["sam", "ola", "jun", "bas"];
const ALL_DAYS = [true, true, true, true, true];
const perfect = PLAYERS.find((p) => p.id === "perfect")!;
/** A perk set that reaches every five o'clock courier of the hard week. */
const COURIER_PERKS: readonly PerkId[] = ["brisk-walk", "back-to-work", "room-hop"];

const withPerks = (world: World, perks: readonly PerkId[]): World => ({
  ...world,
  scenario: { ...world.scenario!, perks },
});

function capeside(scenarioId: string, characterId = "noa"): World {
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "capeside.world",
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

describe.each(SCENARIOS)("Capeside, %s", (scenario) => {
  it.each(CHARACTERS)("can be passed every day as %s", (character) => {
    expect(autoPlay(capeside(scenario, character)).passed).toEqual(ALL_DAYS);
  });

  it("has time for every task and meeting in the week", () => {
    const hard = scenario !== "gadget-monday";
    const world = withPerks(capeside(scenario), hard ? COURIER_PERKS : []);
    const week = playWeek(anyEnding(world), 7, perfect, true);
    expect(week.days.map((d) => d.passed)).toEqual(ALL_DAYS);
    expect(week.total).toBeGreaterThanOrEqual(maxPp(world.files, world.scenario!));
    if (!hard) expect(week.days.reduce((sum, d) => sum + d.tasks, 0)).toBe(offered(world));
  });
});

describe.each(["secret-identities", "villains-intern"])("Capeside's couriers, %s", (hard) => {
  it("need perks for all of the hard week", () => {
    const world = capeside(hard);
    const week = playWeek(world, 7, perfect, true);
    expect(week.days.map((d) => d.passed)).toEqual(ALL_DAYS);
    expect(week.total).toBeLessThan(maxPp(world.files, world.scenario!));
  });

  // Without perks, not even a player who runs and is already at the drafting table makes it.
  it("are each too far to run in the time there is", () => {
    const { files } = capeside(hard);
    const couriers = files.playerSchedule.days.flatMap((d) =>
      d.emails.filter((e) => e.offers?.some((o) => o.taskId.includes("-courier-"))),
    );
    expect(couriers).toHaveLength(5);
    for (const mail of couriers) {
      const task = files.taskBank.tasks.find((t) => t.id === mail.offers![0]!.taskId)!;
      if (task.activity.type !== "fetch") throw new Error(task.id);
      const { pickupKey, recipientKey } = task.activity;
      // The whole way walked from the hotline: stairs and lift included.
      const run = new Playtest(capeside(hard));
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

describe("Capeside's building", () => {
  it("has its hotline, never a computer", () => {
    for (const file of ["lib/schedule-bank.json", "lib/task-bank.json", "cfg/scenarios.json"])
      expect(readFileSync(DIR + file, "utf8"), file).not.toMatch(
        /computer|\bdesktop\b|\binbox\b(?!-)/i,
      );
  });

  it("hides every action figure where it can be picked up", () => {
    const g = new Playtest(capeside("secret-identities"));
    const items = g.run.files.collectibles?.sets[0]?.items ?? [];
    expect(items).toHaveLength(8);
    for (const item of items) {
      expect(g.takeCollectible(item.id)?.first, item.id).toBe(true);
    }
  });

  it.each(["fuse-panel", "mail-bin", "vault-safe", "soup-pot"])("has a game at the %s", (id) => {
    const g = new Playtest(capeside("secret-identities"));
    expect(g.walkToPickup(id)).toBe(true);
    expect(g.useObject(id)).toBeDefined();
  });
});
