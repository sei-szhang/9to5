import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { maxPpOf, scenarioCompletion } from "../../src/app/play/completion";
import { weekTotals } from "../../src/game/day-end";
import { GAME_TYPES, loadPackage, rulesOf, triviaPool, type World } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";

const ROOT = "content/challenge/";
const worlds = readdirSync(ROOT).filter((n) => existsSync(`${ROOT}${n}/${n}.world`));
/** The trivia worlds; the minigame one has no questions and is tested below. */
const ids = worlds.filter((n) => n !== "minigames-1");

function load(id: string, scenarioId?: string): World {
  const dir = `${ROOT}${id}/`;
  const read = loadPackage(
    (n) => JSON.parse(readFileSync(dir + n, "utf8")) as unknown,
    `${id}.world`,
    {
      asset: (p) => new Uint8Array(readFileSync(dir + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
      ...(scenarioId ? { scenarioId } : {}),
    },
  );
  expect(read.problems).toEqual([]);
  if (!read.world) throw new Error(`${id} did not load`);
  return read.world;
}

describe.each(ids)("challenge world %s (SCR-1630)", (id) => {
  const world = load(id);
  const questions = world.files.triviaBank.questions;

  it("loads every scenario as a Challenge", () => {
    const file = JSON.parse(readFileSync(`${ROOT}${id}/cfg/scenarios.json`, "utf8")) as {
      scenarios: { id: string }[];
    };
    for (const s of file.scenarios) expect(load(id, s.id).scenario?.challenge).toBeDefined();
  });

  it("gives every question a source", () => {
    const without = questions.filter((q) => !q.sourceUrl?.startsWith("https://"));
    expect(without.map((q) => q.id)).toEqual([]);
  });

  it("holds at least four times as many questions as each asker draws", () => {
    for (const t of world.files.taskBank.tasks) {
      const a = t.activity;
      if (a.type !== "trivia" || a.selection.mode !== "draw") continue;
      expect(triviaPool(world.files, t).length, t.id).toBeGreaterThanOrEqual(4 * a.selection.count);
    }
  });

  it("can be walked and answered to every trophy, and only that is 100%", () => {
    const g = new Playtest(world);
    g.run.advance(0, 9 * 60);
    const npcs = g.scene.spots.filter((n) => g.run.view(n.id));
    // Whatever is on offer, until nothing new opens: doors and masters open along the way.
    for (let open = true; open;) {
      open = false;
      for (const npc of npcs) {
        if (!g.run.view(npc.id)?.offer || !g.walkToNpc(npc.id)) continue;
        const offer = g.talkTo(npc.id)?.offer;
        const attempt = offer && g.accept(offer.id);
        if (!attempt) continue;
        g.answerTrivia(attempt.id);
        open = true;
      }
    }
    const paths = world.scenario?.challenge?.paths ?? [];
    expect(g.tasks("completed")).toHaveLength(world.files.taskBank.tasks.length);
    expect(paths.filter((p) => !g.run.trophyReady(p.trophy))).toEqual([]);
    // Every right answer is 1 PP and nothing else adds to it, so a perfect run is exactly the max.
    const max = maxPpOf(`preset/${id}`).get(world.scenario!.id)!;
    expect(max).toBe(36);
    expect(weekTotals(g.run).pp).toBe(max);
    const best = (pp: number) => ({ pp, at: "2026-12-26T00:00:00Z", day: 1 });
    expect(scenarioCompletion(best(weekTotals(g.run).pp), max)).toBe(100);
    expect(scenarioCompletion(best(max - 1), max)).toBe(97);
  });

  it("keeps each trophy and its keepsake in a fourth room, shut until the third is done", () => {
    const { files } = world;
    const paths = world.scenario?.challenge?.paths ?? [];
    for (const p of paths) {
      const trophy = files.furnishingLayout.placements.find((f) => f.id === p.trophy)!;
      const item = files.collectibles!.sets[0]!.items.find((c) => c.id === p.collectible)!;
      expect(item.spaceId).toBe(trophy.spaceId);
      expect(files.setup.npcPlacements.filter((n) => n.spaceId === trophy.spaceId)).toEqual([]);
      // In front of the trophy, between it and the door.
      const from = (at: readonly number[]) => Math.hypot(at[0]! - 25, at[1]! - 25);
      expect(from(item.at!)).toBeLessThan(from(trophy.at!));
    }
    const g = new Playtest(world);
    expect(paths.map((p) => g.run.trophyReady(p.trophy))).toEqual([false, false, false, false]);
  });

  it("gives up a trophy that is played past, and keeps the last one", () => {
    const g = new Playtest(world);
    g.run.advance(0, 9 * 60);
    for (let open = true; open;) {
      open = false;
      for (const npc of g.scene.spots) {
        if (!g.run.view(npc.id)?.offer || !g.walkToNpc(npc.id)) continue;
        const offer = g.talkTo(npc.id)?.offer;
        const attempt = offer && g.accept(offer.id);
        if (!attempt) continue;
        g.answerTrivia(attempt.id);
        open = true;
      }
    }
    const trophies = (world.scenario?.challenge?.paths ?? []).map((p) => p.trophy);
    const last = trophies.at(-1)!;
    for (const t of trophies.slice(0, -1)) {
      expect(g.run.leaveTrophy(t), t).toBe(true);
      expect(g.run.takeTrophy(t), t).toBe(false);
    }
    expect(g.run.leaveTrophy(last)).toBe(false);
    expect(g.run.takeTrophy(last)).toBe(true);
    expect(g.run.won).toBe(true);
  });

  it("has 216 questions, six for each asker, harder the deeper the room", () => {
    expect(questions).toHaveLength(216);
    const rank = { easy: 0, medium: 1, hard: 2, extreme: 3 } as const;
    for (const t of world.files.taskBank.tasks) {
      const pool = triviaPool(world.files, t);
      expect(pool, t.id).toHaveLength(6);
      const levels = questions.filter((q) => pool.includes(q.id)).map((q) => q.difficulty);
      expect(new Set(levels), t.id).toEqual(new Set([t.difficulty]));
      for (const need of t.requires ?? []) {
        const before = world.files.taskBank.tasks.find((x) => x.id === need)!;
        expect(rank[before.difficulty]).toBeLessThanOrEqual(rank[t.difficulty]);
      }
    }
  });

  it("has Three Lives and Sudden Death, ended by the third miss and the first", () => {
    const file = JSON.parse(readFileSync(`${ROOT}${id}/cfg/scenarios.json`, "utf8")) as {
      scenarios: { id: string; minReputation: number; challenge: { missCost: number } }[];
    };
    const start = world.files.rules.reputation.start;
    const lives = file.scenarios.map((s) => [
      s.id,
      Math.floor((start - s.minReputation) / s.challenge.missCost) + 1,
    ]);
    expect(lives).toEqual([
      ["three-lives", 3],
      ["sudden-death", 1],
    ]);
  });
});

describe("challenge world minigames-1", () => {
  const world = load("minigames-1");
  const tasks = world.files.taskBank.tasks;
  const paths = world.scenario?.challenge?.paths ?? [];
  const game = (t: (typeof tasks)[number]) =>
    t.activity.type === "minigame" ? t.activity.gameType : "";

  /** Starts `npc`'s game and ends it: solved at once or `used` of the way to the limit, or lost. */
  function play(g: Playtest, npc: string, solve = true, used = 0): number {
    expect(g.walkToNpc(npc), npc).toBe(true);
    const offer = g.talkTo(npc)?.offer;
    const a = offer && g.accept(offer.id);
    if (!a) throw new Error(`${npc} has nothing to start`);
    if (a.sudoku) {
      a.sudoku.elapsed = used * (a.sudoku.seconds ?? 30);
      g.playSudoku(a.id, solve);
    } else if (used > 0 && a.game) {
      g.run.submitGame(a.id, rulesOf(a.game.gameType).solve(a.game.level), used);
    } else g.playGame(a.id, solve);
    return g.run.paidFor(a.id)?.pp ?? 0;
  }

  const start = () => {
    const g = new Playtest(world);
    g.run.advance(0, 9 * 60);
    return g;
  };
  const first = () => world.files.setup.npcPlacements[0]!.id;

  it("has every minigame, three paths of one floor each", () => {
    const own = new Set(tasks.map(game));
    expect([...own].sort()).toEqual([...GAME_TYPES].sort());
    expect(paths).toHaveLength(12);
    expect(tasks).toHaveLength(108);
    const floors = world.files.setup.npcPlacements.map((n) => n.floorId);
    for (const id of new Set(floors)) expect(floors.filter((f) => f === id)).toHaveLength(27);
    expect(new Set(world.files.peopleBank.people.map((p) => p.name.split(" ")[0])).size).toBe(108);
  });

  it("can be walked and played to every trophy, and only quick solves are 100%", () => {
    const g = start();
    const npcs = world.files.setup.npcPlacements.map((n) => n.id);
    for (let open = true; open;) {
      open = false;
      for (const npc of npcs) {
        if (!g.run.view(npc)?.offer || !g.walkToNpc(npc)) continue;
        play(g, npc);
        open = true;
      }
    }
    expect(g.tasks("completed")).toHaveLength(tasks.length);
    expect(g.run.misses).toBe(0);
    expect(paths.filter((p) => !g.run.trophyReady(p.trophy))).toEqual([]);
    const max = maxPpOf("preset/minigames-1").get("three-lives")!;
    expect(max).toBe(1080);
    expect(weekTotals(g.run).pp).toBe(max);
  });

  it("pays a slow solve half, and takes a life for a game not solved or abandoned", () => {
    const g = start();
    expect(play(g, first(), true, 1)).toBe(5);
    const lost = start();
    expect(play(lost, first(), false)).toBe(0);
    expect(lost.run.misses).toBe(1);
    expect(lost.run.spareMisses).toBe(1);
  });

  it("draws a new level each time the run is tried again, and none twice in a run", () => {
    const g = start();
    const npc = first();
    const morning = g.run.snapshot();
    const seen = new Set<string>();
    const level = () => {
      const a = g.run.accept(g.run.view(npc)!.offer!.id)!;
      return a.game?.level.id ?? a.sudoku?.puzzleId ?? "";
    };
    for (let i = 0; i < 12; i += 1) {
      seen.add(level());
      g.run.restore(morning);
    }
    expect(seen.size).toBeGreaterThan(3);
    // A path's three easy players never share a level.
    const three = world.files.setup.npcPlacements.slice(0, 3).map((n) => n.id);
    const drawn = three.map((id) => {
      const a = g.run.accept(g.run.view(id)!.offer!.id)!;
      return a.game?.level.id ?? a.sudoku?.puzzleId;
    });
    expect(new Set(drawn).size).toBe(3);
  });
});
