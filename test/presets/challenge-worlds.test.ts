import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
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

  it("can be walked and answered to every trophy", () => {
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
  });
});
