import { describe, expect, it } from "vitest";
import { goalDirections } from "../../src/game/discovery";
import { mapInfo, mapPoiAt } from "../../src/game/map-info";
import { checkAccess } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";
import { testScenario } from "../helpers/test-scenario";

const F1 = "f1-floor";
const F2 = "f2-floor";
const MIRA = "mira-upstairs";
const DEVON = "devon-at-office";

/** Task goals on the maps (SCR-1040, SCR-1041). */
describe("task goals on the map", () => {
  const floors = testScenario("test-locked-floors");
  const game = (): Playtest => new Playtest(floors, { dayLengthMinutes: 60 });

  it("shows a goal on a locked, unvisited floor, and unlocking the floor leads there", () => {
    const g = game();
    expect(g.taskGoals()).toEqual([]);
    g.accept("mon-visit");
    const goal = g.taskGoals().find((m) => m.id === MIRA)!;
    expect(goal).toMatchObject({ floorId: F2, goal: true, label: "Mira Chen" });
    expect(g.mapSources(F2).markers).toContainEqual(goal);
    expect(goalDirections(floors.world.spec.floors, F1, g.taskGoals())).toEqual({
      up: true,
      down: false,
    });
    // Nothing on a floor not been to can be picked, goal or not.
    expect(mapPoiAt(g.mapSources(F2), goal.position, 1)).toBeUndefined();

    g.accept("mon-trivia");
    g.answerTrivia("mon-trivia");
    expect(g.walkToCoworker(MIRA)).toBe(true);
    const sources = g.mapSources(F2);
    const poi = mapPoiAt(sources, goal.position, 1)!;
    expect(mapInfo(sources, poi)?.lines).toContain("Task goal");
    const [talk] = g.talkTo(MIRA)?.talkTasks ?? [];
    g.run.confirmTalk(talk!.id);
    expect(g.taskGoals().map((m) => m.id)).not.toContain(MIRA);
  });

  it("draws a goal in a room not explored yet in place of the usual symbol", () => {
    const g = new Playtest(testScenario("test-fetch-tasks"));
    expect(g.walkToCoworker(DEVON)).toBe(true);
    g.accept(g.talkTo(DEVON)?.offer?.id ?? "");
    const [goal] = g.taskGoals();
    expect(goal).toMatchObject({ id: "west-parcel", goal: true, always: true });
    const here = g.mapSources(goal!.floorId).markers.filter((m) => m.id === goal!.id);
    expect(here).toEqual([goal]);
  });

  it("is covered by the softlock check when only a task opens the goal's floor", () => {
    const files = structuredClone(floors.files);
    const quiz = files.taskBank.tasks.find((t) => t.id === "planning-check")!;
    Object.assign(quiz.reward, { unlock: [] });
    const problems = checkAccess(files, floors.plan);
    expect(problems.map((p) => p.message).join("\n")).toContain("meet-upstairs");
  });
});
