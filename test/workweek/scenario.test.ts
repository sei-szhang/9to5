/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument -- the test mutates parsed fixture JSON */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  formatScenarioProblem,
  isSolved,
  loadScenario,
  meetingsFeasible,
  type ScenarioLoad,
} from "../../src/workweek";

const DIR = "content/preset/work-week-demo/";
type Doc = Record<string, any>;

function readJson(name: string): Doc | undefined {
  try {
    return JSON.parse(readFileSync(DIR + name, "utf8")) as Doc;
  } catch {
    return undefined;
  }
}

/** Loads the bundled fixture, after `mutate` changes one file. */
function load(file?: string, mutate?: (doc: Doc) => void, setup = "setup.json"): ScenarioLoad {
  return loadScenario(
    (name) => {
      const doc = readJson(name);
      if (doc && name === file) mutate?.(doc);
      return doc;
    },
    setup,
    {
      finishes: "building-finishes.json",
      asset: (path) => {
        try {
          return new Uint8Array(readFileSync(DIR + path));
        } catch {
          return undefined;
        }
      },
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
}

const messages = (r: ScenarioLoad): string[] => r.problems.map(formatScenarioProblem);

describe("Work Week fixture", () => {
  it("loads the bundled demo with no problems", () => {
    const r = load();
    expect(messages(r)).toEqual([]);
    const world = r.scenario?.world;
    expect(world?.starts.map((s) => s.id)).toEqual(["west-desk", "east-desk"]);
    expect(world?.coworkers.every((c) => c.approach !== undefined)).toBe(true);
    expect(world?.spec.floors[0]?.obstacles.filter((o) => o.kind === "furnishing").length).toBe(15);
  });

  it("loads the alternate palette setup", () => {
    expect(messages(load(undefined, undefined, "setup-furnishing-palettes.json"))).toEqual([]);
  });

  it("resolves finishes: the conference room keeps the default floor", () => {
    const f = load().scenario?.finishes;
    expect(f?.defaultFloor).toBe("#929AA3");
    expect(f?.rooms.get("f1-floor/f1-conference")).toEqual({ wall: "#DEE8EF" });
    expect(f?.rooms.has("f1-floor/f1-kitchen")).toBe(false);
  });

  it("has valid Sudoku solutions and a feasible meeting pool", () => {
    const bank = readJson("sudoku-puzzles-bank.json");
    for (const p of bank?.puzzles ?? []) expect(isSolved(p.solution)).toBe(true);
    const wed = readJson("player-schedule-setup.json")?.days[2];
    expect(meetingsFeasible(wed.meetingCandidates, 1)).toBe(true);
    expect(meetingsFeasible(wed.meetingCandidates, 3)).toBe(false);
  });
});

describe("Work Week rejections", () => {
  const cases: [string, string, (d: Doc) => void, RegExp][] = [
    [
      "invalid space",
      "setup.json",
      (d) => (d.coworkerPlacements[0].spaceId = "f1-nowhere"),
      /Unknown space "f1-nowhere"/,
    ],
    [
      "invalid floor",
      "furnishing-layout.json",
      (d) => (d.placements[0].floorId = "f9-floor"),
      /Unknown floor "f9-floor"/,
    ],
    [
      "stale instance id",
      "setup.json",
      (d) => (d.personBindings[0].coworkerId = "devon-gone"),
      /Unknown coworker "devon-gone"/,
    ],
    [
      "stale placement id",
      "setup.json",
      (d) => (d.objectBindings[0].placementId = "old-shelf"),
      /Unknown placement "old-shelf"/,
    ],
    ["short draw", "task-bank.json", (d) => (d.tasks[2].activity.selection.count = 9), /draws 9/],
    [
      "invalid answer id",
      "trivia-bank.json",
      (d) => (d.questions[0].correctChoiceId = "z"),
      /answer "z" is not a choice/,
    ],
    [
      "malformed deadline",
      "player-schedule-setup.json",
      (d) => (d.days[0].emails[0].offers[0].deadline.at = "9:5"),
      /deadline/i,
    ],
    [
      "deadline before the offer",
      "player-schedule-setup.json",
      (d) => (d.days[0].emails[1].offers[0].deadline.at = "11:00"),
      /not after the offer time/,
    ],
    [
      "deadline after 17:00",
      "player-schedule-setup.json",
      (d) => (d.days[0].emails[0].offers[0].deadline.at = "17:30"),
      /by 17:00/,
    ],
    [
      "impossible meeting pool",
      "player-schedule-setup.json",
      (d) => ((d.days[2].meetingsToSelect = 2), (d.days[2].meetingCandidates[1].start = "14:30")),
      /non-overlapping meetings/,
    ],
    [
      "bad Sudoku givens",
      "sudoku-puzzles-bank.json",
      (d) => {
        const g = d.puzzles[0].givens;
        const s = d.puzzles[0].solution;
        g[0][0] = (s[0][0] % 6) + 1;
      },
      /givens disagree/,
    ],
    [
      "unknown palette",
      "furnishing-layout.json",
      (d) => (d.placements[0].paletteId = "neon"),
      /Unknown palette "neon"/,
    ],
    [
      "palette on a built-in prop",
      "furnishing-layout.json",
      (d) => (d.placements[4].paletteId = "warm"),
      /palette needs a furnishing with a GLB/,
    ],
    [
      "at and atPct together",
      "furnishing-layout.json",
      (d) => (d.placements[0].at = [4, 2]),
      /exactly one of at and atPct/,
    ],
    [
      "placement outside its room",
      "furnishing-layout.json",
      (d) => (d.placements[0].atPct = [99, 50]),
      /does not fit inside its room/,
    ],
    [
      "rotated footprint that cannot fit",
      "furnishing-layout.json",
      (d) => ((d.placements[10].yawDeg = 90), (d.placements[10].scale = 2.4)),
      /does not fit|overlaps/,
    ],
    [
      "footprint on a door",
      "furnishing-layout.json",
      (d) => (d.placements[0].atPct = [50, 92]),
      /blocks door "f1-door-office-west"/,
    ],
    [
      "overlapping furnishings",
      "furnishing-layout.json",
      (d) => (d.placements[11].atPct = [50, 51.666667]),
      /overlaps/,
    ],
    [
      "unknown finishes preset",
      "building-finishes.json",
      (d) => (d.roomOverrides[0].presetId = "pink"),
      /Unknown preset "pink"/,
    ],
    [
      "wrong building id",
      "furnishing-layout.json",
      (d) => (d.buildingId = "fb-other"),
      /building id differs/,
    ],
    ["schema violation", "people-bank.json", (d) => (d.people[0].extra = 1), /people-bank.json/],
    [
      "unknown game module",
      "setup.json",
      (d) => (d.puzzleBanks[0].gameType = "chess"),
      /Unknown game module/,
    ],
  ];
  it.each(cases)("rejects %s", (_name, file, mutate, expected) => {
    const r = load(file, mutate);
    expect(r.scenario).toBeUndefined();
    expect(messages(r).join("\n")).toMatch(expected);
  });
});
