/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument -- the test mutates parsed fixture JSON */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  formatScenarioProblem,
  isSolved,
  loadPackage,
  meetingsFeasible,
  type ScenarioLoad,
} from "../../src/workweek";

const DIR = "content/preset/full-scenario-test/";
type Doc = Record<string, any>;

function readJson(name: string): Doc | undefined {
  try {
    return JSON.parse(readFileSync(DIR + name, "utf8")) as Doc;
  } catch {
    return undefined;
  }
}

const PACKAGE = "full-scenario-test.scnr";

/** Loads the bundled fixture's variant, after `mutate` changes one file (a path in the folder). */
function load(file?: string, mutate?: (doc: Doc) => void, variantId = "alice"): ScenarioLoad {
  return loadPackage(
    (name) => {
      const doc = readJson(name);
      if (doc && name === file) mutate?.(doc);
      return doc;
    },
    PACKAGE,
    {
      asset: (path) => {
        try {
          return new Uint8Array(readFileSync(DIR + path));
        } catch {
          return undefined;
        }
      },
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
      variantId,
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
    expect(world?.spec.floors[0]?.obstacles.filter((o) => o.kind === "furnishing").length).toBe(17);
  });

  it("loads variant Bob with his identity", () => {
    const r = load(undefined, undefined, "bob");
    expect(messages(r)).toEqual([]);
    expect(r.scenario?.variant?.player.name).toBe("Bob");
    expect(r.scenario?.files.setup.files.furnishingLayout).toBe("cfg/furnishings.json");
  });

  it("resolves finishes: white walls, gray floors, a few rooms slightly different", () => {
    const f = load().scenario?.finishes;
    expect(f?.defaultFloor).toBe("#8C8C8C");
    expect(f?.defaultWall).toBe("#FFFFFF");
    expect(f?.rooms.get("f1-floor/f1-conference")).toEqual({ floor: "#8A8F96", wall: "#EAF1F8" });
    expect(f?.rooms.get("f1-floor/f1-kitchen")).toEqual({ wall: "#FBF1E2" });
    expect(f?.rooms.get("f2-floor/f2-it")).toEqual({ floor: "#6E7378", wall: "#F4F4F4" });
    expect(f?.rooms.has("f1-floor/f1-office-west")).toBe(false);
  });

  it("has valid Sudoku solutions and a feasible meeting pool", () => {
    const bank = readJson("lib/sudoku-puzzles-bank.json");
    for (const p of bank?.puzzles ?? []) expect(isSolved(p.solution)).toBe(true);
    const wed = readJson("cfg/player-schedule-setup.json")?.days[2];
    expect(meetingsFeasible(wed.meetingCandidates, 1)).toBe(true);
    expect(meetingsFeasible(wed.meetingCandidates, 3)).toBe(false);
  });
});

describe("Work Week rejections", () => {
  const cases: [string, string, (d: Doc) => void, RegExp][] = [
    [
      "invalid space",
      "cfg/setup.json",
      (d) => (d.coworkerPlacements[0].spaceId = "f1-nowhere"),
      /Unknown space "f1-nowhere"/,
    ],
    [
      "invalid floor",
      "cfg/furnishings.json",
      (d) => (d.placements[0].floorId = "f9-floor"),
      /Unknown floor "f9-floor"/,
    ],
    [
      "stale instance id",
      "cfg/setup.json",
      (d) => (d.personBindings[0].coworkerId = "devon-gone"),
      /Unknown coworker "devon-gone"/,
    ],
    [
      "stale placement id",
      "cfg/setup.json",
      (d) => (d.objectBindings[0].placementId = "old-shelf"),
      /Unknown placement "old-shelf"/,
    ],
    [
      "short draw",
      "lib/task-bank.json",
      (d) => (d.tasks[2].activity.selection.count = 9),
      /draws 9/,
    ],
    [
      "invalid answer id",
      "lib/trivia-bank.json",
      (d) => (d.questions[0].correctChoiceId = "z"),
      /answer "z" is not a choice/,
    ],
    [
      "malformed deadline",
      "cfg/player-schedule-setup.json",
      (d) => (d.days[0].emails[0].offers[0].deadline.at = "9:5"),
      /deadline/i,
    ],
    [
      "deadline before the offer",
      "cfg/player-schedule-setup.json",
      (d) => (d.days[0].emails[1].offers[0].deadline.at = "11:00"),
      /not after the offer time/,
    ],
    [
      "deadline after 17:00",
      "cfg/player-schedule-setup.json",
      (d) => (d.days[0].emails[0].offers[0].deadline.at = "17:30"),
      /by 17:00/,
    ],
    [
      "impossible meeting pool",
      "cfg/player-schedule-setup.json",
      (d) => ((d.days[2].meetingsToSelect = 2), (d.days[2].meetingCandidates[1].start = "14:30")),
      /non-overlapping meetings/,
    ],
    [
      "unannounced meeting that appears after it starts",
      "cfg/player-schedule-setup.json",
      (d) => (d.days[0].meetingCandidates[0].appearsAt = "11:00"),
      /appearsAt 11:00 must be from 09:00 and before the meeting starts/,
    ],
    [
      "invited meeting that also has appearsAt",
      "cfg/player-schedule-setup.json",
      (d) => (d.days[2].meetingCandidates[0].appearsAt = "10:00"),
      /cannot also have appearsAt/,
    ],
    [
      "meeting ending after 16:30",
      "cfg/player-schedule-setup.json",
      (d) => (d.days[3].meetingCandidates[0].end = "16:45"),
      /must start by 09:00 and end by 16:30/,
    ],
    [
      "bad Sudoku givens",
      "lib/sudoku-puzzles-bank.json",
      (d) => {
        const g = d.puzzles[0].givens;
        const s = d.puzzles[0].solution;
        g[0][0] = (s[0][0] % 6) + 1;
      },
      /givens disagree/,
    ],
    [
      "unknown palette",
      "cfg/furnishings.json",
      (d) => (d.placements[0].paletteId = "neon"),
      /Unknown palette "neon"/,
    ],
    [
      "palette on a built-in prop",
      "cfg/furnishings.json",
      (d) => (d.placements[4].paletteId = "warm"),
      /palette needs a furnishing with a GLB/,
    ],
    [
      "at and atPct together",
      "cfg/furnishings.json",
      (d) => (d.placements[0].at = [4, 2]),
      /exactly one of at and atPct/,
    ],
    [
      "placement outside its room",
      "cfg/furnishings.json",
      (d) => (d.placements[0].atPct = [99, 50]),
      /does not fit inside its room/,
    ],
    [
      "rotated footprint that cannot fit",
      "cfg/furnishings.json",
      (d) => ((d.placements[10].yawDeg = 90), (d.placements[10].scale = 2.4)),
      /does not fit|overlaps/,
    ],
    [
      "footprint on a door",
      "cfg/furnishings.json",
      (d) => (d.placements[0].atPct = [50, 92]),
      /blocks door "f1-door-office-west"/,
    ],
    [
      "overlapping furnishings",
      "cfg/furnishings.json",
      (d) => (d.placements[11].atPct = [50, 51.666667]),
      /overlaps/,
    ],
    [
      "unknown finishes preset",
      "cfg/building-finishes.json",
      (d) => (d.roomOverrides[0].presetId = "pink"),
      /Unknown preset "pink"/,
    ],
    [
      "wrong building id",
      "cfg/furnishings.json",
      (d) => (d.buildingId = "fb-other"),
      /building id differs/,
    ],
    [
      "schema violation",
      "lib/people-bank.json",
      (d) => (d.people[0].extra = 1),
      /lib\/people-bank.json/,
    ],
    [
      "unknown game module",
      PACKAGE,
      (d) => (d.library.puzzleBanks[0].gameType = "chess"),
      /Unknown game module/,
    ],
    [
      "a file the package names is missing",
      PACKAGE,
      (d) => (d.library.taskBank = "lib/gone.json"),
      /lib\/gone.json: The file is missing/,
    ],
    [
      "a path that leaves the folder",
      "cfg/variants.json",
      (d) => (d.variants[0].config.rules = "../rules.json"),
      /variants.0.config.rules/,
    ],
    [
      "duplicate variant ids",
      "cfg/variants.json",
      (d) => (d.variants[1].id = "alice"),
      /Duplicate variant id/,
    ],
    [
      "a start room without a start computer",
      "cfg/variants.json",
      (d) => (d.variants[0].player.startRoom.spaceId = "f1-kitchen"),
      /start room "f1-floor\/f1-kitchen" has no start computer/,
    ],
    [
      "a setup that still lists files (version 2)",
      "cfg/setup.json",
      (d) => (d.version = 2),
      /setup/,
    ],
    [
      "a walking coworker a task sends the player to",
      "cfg/setup.json",
      (d) =>
        (d.coworkerPlacements[0].walk = {
          where: { type: "route", rooms: ["f1-kitchen", "f1-mail"] },
          when: { type: "scheduled", times: ["10:00"] },
        }),
      /Binding "delivery-contact" sends the player to this coworker, so they must not walk/,
    ],
    [
      "a walk to an unknown room",
      "cfg/setup.json",
      (d) => (d.coworkerPlacements[3].walk.where.rooms[0] = "f1-nowhere"),
      /priya-wanders\/walk.*Unknown space "f1-nowhere"/,
    ],
    [
      "a walk time outside the workday",
      "cfg/setup.json",
      (d) => (d.coworkerPlacements[5].walk.when.times[0] = "08:00"),
      /Walk time 08:00 is outside the workday/,
    ],
    [
      "a random wait whose min is above its max",
      "cfg/setup.json",
      (d) => (d.coworkerPlacements[3].walk.when.everyMinutes = { min: 40, max: 20 }),
      /everyMinutes.min is larger than everyMinutes.max/,
    ],
    [
      "a walker who starts inside a wall",
      "cfg/setup.json",
      (d) => (d.coworkerPlacements[3].at = [29.05, 11]),
      /must be free floor|stands outside/,
    ],
  ];
  it.each(cases)("rejects %s", (_name, file, mutate, expected) => {
    const r = load(file, mutate);
    expect(r.scenario).toBeUndefined();
    expect(messages(r).join("\n")).toMatch(expected);
  });
});
