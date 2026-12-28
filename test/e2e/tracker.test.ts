import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { newMeetingIds } from "../../src/game/new-meetings";
import { needsTasksWindow, trackerGoals, trackerTasks } from "../../src/game/tracker-model";
import { loadPackage, type World } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";
import { fixtureAsset } from "../helpers/test-world";

function load(folder: string, file: string, scenarioId?: string): World {
  const loaded = loadPackage((n) => JSON.parse(readFileSync(folder + n, "utf8")) as unknown, file, {
    asset: fixtureAsset(folder.split("/").at(-2) ?? ""),
    now: "2000-01-01T00:00:00.000Z",
    appVersion: "test",
    ...(scenarioId === undefined ? {} : { scenarioId }),
  });
  if (!loaded.world) throw new Error(JSON.stringify(loaded.problems));
  return loaded.world;
}

describe("On-screen tracker (SCR-1030, SCR-1031)", () => {
  it("lists today's goals and each task from accept until it is done", () => {
    const g = new Playtest(load("test/fixtures/worlds/objectives/", "objectives.world", "nia"));
    const tasks = () => trackerTasks(g.run.attempts.values(), g.run.epics());
    expect(trackerGoals(g.run.dayReport(0))).toHaveLength(1);
    expect(needsTasksWindow(g.run)).toBe(false);
    g.walkToComputer();
    g.useComputer();
    g.accept("mon-talk");
    expect(needsTasksWindow(g.run)).toBe(false);
    expect(tasks().filter((t) => t.kind === "task")).toHaveLength(1);
    g.walkToNpc("devon-at-office");
    g.run.confirmTalk("mon-talk");
    expect(needsTasksWindow(g.run)).toBe(false);
    expect(tasks().filter((t) => t.kind === "task")).toHaveLength(0);
    expect(trackerGoals(g.run.dayReport(0))[0]?.met).toBe(true);
  });

  it("calls to the Tasks window while a game or quiz there waits (SCR-2422)", () => {
    const g = new Playtest(load("test/fixtures/worlds/minigames/", "minigames.world"));
    g.walkToComputer();
    g.useComputer();
    for (const m of g.run.inbox) for (const id of m.offerIds) g.accept(id);
    const open = [...g.run.attempts.values()].filter((a) => a.status === "active");
    expect(open.length).toBeGreaterThan(0);
    expect(needsTasksWindow(g.run)).toBe(
      open.some(
        (a) => (a.game ?? a.sudoku ?? a.trivia) !== undefined && g.run.placeToGo(a) === undefined,
      ),
    );
    expect(needsTasksWindow(g.run)).toBe(true);
    for (const a of open) g.run.abandon(a.id);
    expect(needsTasksWindow(g.run)).toBe(false);
  });

  it("marks an invitation as new until it is read, answered or looked at", () => {
    const g = new Playtest(load("test/fixtures/worlds/meetings/", "meetings.world"));
    for (let minute = 9 * 60; minute <= 17 * 60; minute += 15) {
      if (newMeetingIds(g.run, new Set()).length > 0) break;
      g.run.advance(0, minute);
    }
    const [id] = newMeetingIds(g.run, new Set());
    expect(newMeetingIds(g.run, new Set([id!]))).not.toContain(id);
    expect(g.run.respondToInvitation(id!, false)).toBe(true);
    expect(newMeetingIds(g.run, new Set())).not.toContain(id);
  });
});
