import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPackage, type World } from "../../src/workweek";
import { PLAYERS } from "../../tools/difficulty/players";
import { playWeek } from "../../tools/difficulty/week";

const DIR = "content/story/topple-and-co/";
const ID = "secret-send-off";

function send(): World {
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "topple-and-co.world",
    {
      asset: (p) => (existsSync(DIR + p) ? new Uint8Array(readFileSync(DIR + p)) : undefined),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
      scenarioId: ID,
    },
  );
  if (!load.world || load.problems.length > 0) throw new Error(JSON.stringify(load.problems));
  return load.world;
}

describe("Topple & Co., Ep. 3: The Secret Send-off", () => {
  const world = send();
  const perfect = PLAYERS[0]!;
  const tasks = world.files.taskBank.tasks.filter((t) => t.id.startsWith("s-"));

  it("opens only after Ep. 2", () => {
    expect(world.scenario?.requires).toBe("return-to-sender");
  });

  it("can be passed every day", () => {
    const week = playWeek(world, 1, perfect);
    expect(week.days.map((d) => d.passed)).toEqual([true, true, true, true, true]);
  });

  it("lets a player finish every task, path and meeting in the week", () => {
    const week = playWeek(world, 1, perfect, true);
    expect(week.days.reduce((n, d) => n + d.tasks, 0)).toBe(tasks.length);
    expect(tasks.every((t) => t.difficulty === "easy")).toBe(true);
  });

  it("has six paths of three steps each", () => {
    const paths = (world.files.taskBank.epics ?? []).filter((e) => e.id.startsWith("s-"));
    expect(paths).toHaveLength(6);
    for (const p of paths)
      expect(
        tasks.filter((t) => t.epicId === p.id),
        p.id,
      ).toHaveLength(3);
  });

  it("has the sender's words for every step of its meetings", () => {
    const meetings = world.files.scheduleBank.meetings.filter((m) => m.id.startsWith("s-"));
    expect(meetings).toHaveLength(3);
    for (const m of meetings)
      expect(Object.keys(m.briefing ?? {}).sort(), m.id).toEqual(
        [...m.taskIds, ...(m.promptIds ?? [])].sort(),
      );
  });
});
