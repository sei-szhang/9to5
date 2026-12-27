import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { maxPpOf, scenarioCompletion } from "../../src/app/play/completion";
import { weekTotals } from "../../src/game/day-end";
import { loadPackage, triviaPool, type World } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";

const ROOT = "content/challenge/";
const ids = readdirSync(ROOT).filter((n) => existsSync(`${ROOT}${n}/${n}.world`));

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
