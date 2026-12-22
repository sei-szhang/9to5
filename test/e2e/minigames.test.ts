import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  basePp,
  blockFits,
  drawCable,
  findLevel,
  gameLabel,
  gameScore,
  loadPackage,
  MINIGAME_TYPES,
  rulesOf,
  type SudokuPuzzle,
  typeLabel,
  type Scenario,
} from "../../src/workweek";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

const FRI = 4;

/** Test: Minigames, where coworkers hand out games and quizzes. */
function testMinigames(): Scenario {
  const dir = "content/test/test-minigames/";
  const loaded = loadPackage(
    (n) => JSON.parse(readFileSync(dir + n, "utf8")) as unknown,
    "test-minigames.scnr",
    {
      asset: (p) => new Uint8Array(readFileSync(dir + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
  if (!loaded.scenario) throw new Error(JSON.stringify(loaded.problems));
  return loaded.scenario;
}

/** A run on Friday morning, when the Full Scenario Test mails one task per minigame. */
function onFriday(): Playtest {
  const g = new Playtest(demoScenario());
  g.skipTo(FRI, 9 * 60 + 30);
  return g;
}

describe("minigames (SCR-500)", () => {
  it.each(MINIGAME_TYPES)("%s: a winning answer solves the task and pays", (type) => {
    const g = onFriday();
    const a = g.accept(`offer-${type}`);
    expect(a?.game?.gameType).toBe(type);
    expect(a && typeLabel(a.offer.task.activity)).toBe(`Minigame · ${gameLabel(type)}`);
    expect(g.playGame(a?.id ?? "")).toBe("solved");
    expect(a?.quality).toBe(1);
  });

  it.each(MINIGAME_TYPES)("%s: doing nothing earns no quality", (type) => {
    const g = onFriday();
    const a = g.accept(`offer-${type}`);
    expect(g.playGame(a?.id ?? "", false)).not.toBe("solved");
  });

  it("help marks the game once and starts the shared cooldown", () => {
    const g = onFriday();
    const a = g.accept("offer-stapler-timing");
    const b = g.accept("offer-copier-jam");
    expect(g.run.helpGame(a?.id ?? "")).toBe(true);
    expect(a?.game?.helped).toBe(true);
    expect(g.run.helpGame(b?.id ?? "")).toBe(false);
  });

  it("plays a repeatable minigame again, and pays again (SCR-650)", () => {
    const g = onFriday();
    const a = g.accept("offer-stapler-timing");
    expect(g.run.canReplay(a?.id ?? "")).toBe(false);
    g.playGame(a?.id ?? "");
    const ep = g.run.ep;
    const again = g.run.replay(a?.id ?? "");
    expect(again?.status).toBe("active");
    expect(again?.game?.seed).not.toBe(a?.game?.seed);
    expect(g.playGame(a?.id ?? "")).toBe("solved");
    expect(g.run.ep).toBe(ep + (a?.offer.task.reward.ep ?? 0));
  });

  it("does not replay a task that is not repeatable", () => {
    const g = onFriday();
    const a = g.accept("offer-copier-jam");
    g.playGame(a?.id ?? "");
    expect(g.run.canReplay(a?.id ?? "")).toBe(false);
  });

  it("keeps progress while the panel is closed, and abandoning pays nothing", () => {
    const g = onFriday();
    const a = g.accept("offer-inbox-sort");
    g.run.setGameProgress(a?.id ?? "", { answers: [true] });
    expect(a?.game?.progress).toEqual({ answers: [true] });
    g.run.abandon(a?.id ?? "");
    expect(g.playGame(a?.id ?? "")).toBeUndefined();
  });

  it("pays part for a partly right answer", () => {
    const g = onFriday();
    const a = g.accept("offer-spreadsheet-sum");
    const level = a?.game?.level;
    const answer = level ? rulesOf("spreadsheet-sum").solve(level) : [];
    expect(g.run.submitGame(a?.id ?? "", (answer as number[][]).slice(0, 2))).toBe("done");
    expect(a?.quality).toBeCloseTo(2 / 3);
  });

  it("offers no more tries once a game is abandoned (SCR-810)", () => {
    const g = onFriday();
    const first = g.accept("offer-copier-jam");
    g.run.abandon(first?.id ?? "");
    expect(g.run.canReplay(first?.id ?? "")).toBe(false);
    // Abandoning a replay keeps what the first play earned, and ends the replays.
    const a = g.accept("offer-stapler-timing");
    g.playGame(a?.id ?? "");
    const pp = g.run.pp;
    g.run.replay(a?.id ?? "");
    g.run.abandon(a?.id ?? "");
    expect(g.run.attempts.get(a?.id ?? "")?.status).toBe("completed");
    expect(g.run.canReplay(a?.id ?? "")).toBe(false);
    expect(g.run.pp).toBe(pp);
  });

  it("takes PP off a slow solve, but still counts it as solved (SCR-810)", () => {
    const g = onFriday();
    const a = g.accept("offer-spreadsheet-sum");
    const level = a?.game?.level;
    const answer = level ? rulesOf("spreadsheet-sum").solve(level) : [];
    const before = g.run.pp;
    expect(g.run.submitGame(a?.id ?? "", answer, 1)).toBe("solved");
    expect(a?.quality).toBe(1);
    expect(a?.score).toBe(0.5);
    const { ppMin, ppMax } = a?.offer.task.reward ?? { ppMin: 0, ppMax: 0 };
    expect(g.run.pp - before).toBe(basePp({ ppMin, ppMax }, 0.5));
  });

  it("scores speed in full for half of the time, then less", () => {
    expect([0, 0.5, 0.75, 1].map((used) => gameScore(1, used))).toEqual([1, 1, 0.75, 0.5]);
    expect(gameScore(0, 0)).toBe(0);
  });

  it("takes score off for every stapler miss", () => {
    const rules = rulesOf("stapler-timing");
    const level = { id: "x", difficulty: "easy", zoneWidth: 0.2, sweepSeconds: 2 } as const;
    const hits = rules.solve(level) as number[];
    expect(rules.care?.(level, hits, false)).toBe(1);
    expect(rules.care?.(level, [0, ...hits], false)).toBeCloseTo(0.9);
  });

  it("is underway once a game was started and left", () => {
    const g = onFriday();
    const a = g.accept("offer-copier-jam");
    expect(g.run.underway(a?.id ?? "")).toBe(false);
    g.run.setGameProgress(a?.id ?? "", { clock: { started: true, t: 4 } });
    expect(g.run.underway(a?.id ?? "")).toBe(true);
    expect(a?.game?.progress).toEqual({ clock: { started: true, t: 4 } });
  });

  it("draws cables step by step and never through another one", () => {
    const pairs = [
      [
        [0, 0],
        [0, 2],
      ],
      [
        [1, 1],
        [2, 2],
      ],
    ] as const;
    let d = drawCable(pairs, { paths: [[], []], pair: -1 }, [0, 0], true);
    d = drawCable(pairs, d, [0, 1], false);
    d = drawCable(pairs, d, [1, 1], false); // the other pair's port
    expect(d.paths[0]).toEqual([
      [0, 0],
      [0, 1],
    ]);
    d = drawCable(pairs, d, [0, 0], false); // back again
    expect(d.paths[0]).toEqual([[0, 0]]);
  });

  it("refuses overlapping meetings", () => {
    const level = {
      id: "x",
      difficulty: "easy",
      rows: 3,
      columns: 3,
      busy: [],
      blocks: [
        { label: "a", cells: [[0, 0]] },
        { label: "b", cells: [[0, 0]] },
      ],
    } as const;
    const placed = [{ block: 0, row: 0, column: 0 }];
    expect(blockFits(level, placed, { block: 1, row: 0, column: 0 })).toBe(false);
    expect(blockFits(level, placed, { block: 1, row: 0, column: 1 })).toBe(true);
  });
});

const GAME_TYPES = ["sudoku-4x4", ...MINIGAME_TYPES];

/** The one coworker of Test: Minigames who hands out this game. */
function coworkerFor(scenario: Scenario, gameType: string): string {
  const game = gameType === "sudoku-4x4" ? "sudoku" : gameType;
  const found = scenario.files.setup.coworkerPlacements.find((c) => c.id.endsWith(`-${game}`));
  if (!found) throw new Error(`no coworker for ${gameType}`);
  return found.id;
}

/** Wins the attempt, Sudoku from its bank's solution. */
function win(g: Playtest, scenario: Scenario, id: string): string | undefined {
  const sudoku = g.run.attempts.get(id)?.sudoku;
  if (!sudoku) return g.playGame(id);
  const level = findLevel(scenario.files, sudoku.gameType, sudoku.puzzleId) as
    SudokuPuzzle | undefined;
  g.run.setBoard(id, level?.solution ?? []);
  return g.run.submitSudoku(id);
}

describe("Test: Minigames", () => {
  const scenario = testMinigames();

  it("has one coworker per game, all in the room where the player starts", () => {
    const { coworkerPlacements } = scenario.files.setup;
    expect(coworkerPlacements).toHaveLength(GAME_TYPES.length);
    expect(new Set(coworkerPlacements.map((c) => c.spaceId))).toEqual(new Set(["f1-office-west"]));
  });

  it.each(GAME_TYPES)("%s: offered right away, started from the dialog, played again", (type) => {
    const g = new Playtest(scenario);
    g.skipTo(0, 9 * 60 + 5);
    const coworker = coworkerFor(scenario, type);
    expect(g.walkToCoworker(coworker)).toBe(true);
    const offer = g.talkTo(coworker)?.offer;
    expect(offer?.task.activity).toMatchObject({ gameType: type, repeatable: true });
    const a = g.run.accept(offer?.id ?? "");
    expect(g.run.startableFrom(coworker)).toEqual([a]);
    expect(win(g, scenario, a?.id ?? "")).toBe("solved");
    expect(g.run.replay(a?.id ?? "")).toBeDefined();
    expect(win(g, scenario, a?.id ?? "")).toBe("solved");
  });

  it("also mails all ten games on Monday", () => {
    const g = new Playtest(scenario);
    g.skipTo(0, 9 * 60 + 5);
    for (const type of GAME_TYPES) {
      const a = g.accept(`offer-${type === "sudoku-4x4" ? "sudoku" : type}`);
      expect(a?.offer.task.activity, type).toMatchObject({ gameType: type, repeatable: true });
      expect(win(g, scenario, a?.id ?? ""), type).toBe("solved");
    }
  });

  it("drops an abandoned task from the dialog", () => {
    const g = new Playtest(scenario);
    const coworker = coworkerFor(scenario, "copier-jam");
    g.walkToCoworker(coworker);
    const a = g.run.accept(g.talkTo(coworker)?.offer?.id ?? "");
    expect(g.run.startableFrom(coworker)).toEqual([a]);
    g.run.abandon(a?.id ?? "");
    expect(g.run.startableFrom(coworker)).toEqual([]);
  });
});
