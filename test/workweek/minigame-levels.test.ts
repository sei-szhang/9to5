import { describe, expect, it } from "vitest";
import { validateFile } from "../../src/app/worlds/validate-file";
import {
  capSeconds,
  drawLevels,
  extremeSeconds,
  GAMES,
  givensMatch,
  isMinigameType,
  isSolved,
  MINIGAME_TYPES,
  SHARED_BANKS,
  solveSlide,
  staplerHearts,
  staplerTargets,
  type AnyLevel,
  type Levels,
  type SudokuPuzzle,
} from "../../src/workweek";
import { demoWorld } from "../helpers/demo-world";

const TIERS = ["easy", "medium", "hard"];

/** How many answers a Sudoku's givens allow, up to two. */
function sudokuAnswers({ givens }: SudokuPuzzle): number {
  const board = givens.map((r) => [...r]);
  const n = board.length;
  const boxRows = 2;
  const boxColumns = n / 2;
  let found = 0;
  const fill = (at: number): void => {
    if (at === n * n) {
      found += 1;
      return;
    }
    const r = Math.floor(at / n);
    const c = at % n;
    const row = board[r] ?? [];
    if (row[c] !== 0) {
      fill(at + 1);
      return;
    }
    for (let v = 1; v <= n && found < 2; v += 1) {
      const top = r - (r % boxRows);
      const left = c - (c % boxColumns);
      const box = board
        .slice(top, top + boxRows)
        .flatMap((line) => line.slice(left, left + boxColumns));
      if (row.includes(v) || board.some((line) => line[c] === v) || box.includes(v)) continue;
      row[c] = v;
      fill(at + 1);
      row[c] = 0;
    }
  };
  fill(0);
  return found;
}

const count = <T>(list: readonly T[], of: (t: T) => number): number =>
  list.reduce((sum, t) => sum + of(t), 0);

/**
 * How much a level asks of the player per second it gives: what "harder" means here (SCR-760).
 * Harder content in the same time, or the same content in less, both raise it.
 */
function demand(game: string, level: AnyLevel): number {
  const seconds = (level as { seconds?: number }).seconds ?? 0;
  switch (game) {
    case "sudoku-4x4":
    case "sudoku-6x6":
      return count((level as SudokuPuzzle).givens.flat(), (v) => (v === 0 ? 1 : 0)) / seconds;
    case "inbox-sort":
      return 1 / (level as Levels["inbox-sort"]).secondsPerEmail;
    case "cable-connect": {
      const l = level as Levels["cable-connect"];
      return (l.pairs.length * (l.size ?? 5) + (l.walls?.length ?? 0)) / seconds;
    }
    case "stapler-timing": {
      const l = level as Levels["stapler-timing"];
      const moving = 1 + 3 * (l.zoneSwing ?? 0) + (l.surge ?? 0) + 3 * (1 - (l.shrink ?? 1));
      const { hits, presses } = staplerTargets(l);
      return (moving * (1 + hits / presses)) / (l.zoneWidth * l.sweepSeconds);
    }
    case "spreadsheet-sum": {
      const l = level as Levels["spreadsheet-sum"];
      return (count(l.rounds, (r) => r.cells.length) * ((l.pick ?? 2) - 1) ** 2) / seconds;
    }
    case "meeting-memory": {
      const l = level as Levels["meeting-memory"];
      const swaps = l.swapEvery ? 12 / l.swapEvery : 0;
      return ((l.pairs ?? 4) * 10 - (l.preview ?? 0) * 2 + swaps) / seconds;
    }
    case "copier-jam":
      return (solveSlide((level as Levels["copier-jam"]).tiles)?.length ?? 0) / seconds;
    case "coffee-run": {
      const l = level as Levels["coffee-run"];
      const boxes = count(l.obstacles, (o) => (typeof o === "number" ? 1 : 2));
      return boxes / seconds / (l.sight ?? 1.8);
    }
    case "spot-the-typo": {
      const l = level as Levels["spot-the-typo"];
      return (l.typos.length * 20 + l.memo.split(/\s+/).length) / seconds;
    }
    default: {
      const l = level as Levels["calendar-tetris"];
      return (count(l.blocks, (b) => b.cells.length) + 2 * l.blocks.length) / seconds;
    }
  }
}

/** What a level is made of, without its name and clock: two the same would be a repeat. */
function content(game: string, level: AnyLevel): string {
  const { id: _id, difficulty: _difficulty, ...rest } = level as unknown as Record<string, unknown>;
  // Meeting Memory has no content but its settings, and Stapler Timing none but its motion.
  if (game !== "meeting-memory") delete rest.seconds;
  return JSON.stringify(rest);
}

describe("the shared minigame levels (SCR-760)", () => {
  it("cover every game", () => {
    expect(SHARED_BANKS.map((b) => b.gameType).sort()).toEqual(
      ["sudoku-4x4", "sudoku-6x6", ...MINIGAME_TYPES].sort(),
    );
  });

  describe.each(SHARED_BANKS.map((b) => [b.gameType, b] as const))("%s", (game, bank) => {
    const levels = bank.puzzles as readonly AnyLevel[];

    it("matches the schema, with 10 easy, 10 medium and 10 hard named in order", () => {
      expect(validateFile(`${game}.json`, JSON.stringify(bank), bank.format)).toMatchObject({
        ok: true,
      });
      expect(levels.map((l) => l.id)).toEqual(
        TIERS.flatMap((t) =>
          Array.from({ length: 10 }, (_, i) => `${game}-${t}-${String(i + 1).padStart(2, "0")}`),
        ),
      );
      for (const l of levels) expect(l.id).toContain(`-${l.difficulty}-`);
    });

    it("can all be won", () => {
      for (const level of levels) {
        if (isMinigameType(game)) {
          const rules = GAMES[game];
          expect(rules.check(level as never), level.id).toBeUndefined();
          const answer = rules.solve(level as never);
          expect(rules.score(level as never, answer as never, false), level.id).toBe(1);
        } else {
          const p = level as SudokuPuzzle;
          expect(isSolved(p.solution) && givensMatch(p.givens, p.solution), level.id).toBe(true);
          expect(sudokuAnswers(p), level.id).toBe(1);
        }
      }
    });

    it("never repeat", () => {
      expect(new Set(levels.map((l) => content(game, l))).size).toBe(30);
    });

    it("get harder one after the other, within 30 seconds", () => {
      const asked = levels.map((l) => demand(game, l));
      asked.forEach((d, i) => {
        if (i > 0) expect(d, levels[i]?.id).toBeGreaterThan(asked[i - 1] ?? 0);
      });
      for (const l of levels) {
        const seconds =
          game === "inbox-sort"
            ? (l as Levels["inbox-sort"]).secondsPerEmail *
              (l as Levels["inbox-sort"]).emails.length
            : ((l as { seconds?: number }).seconds ?? Infinity);
        expect(seconds, l.id).toBeLessThanOrEqual(30);
      }
    });
  });

  it("start Coffee Run at a full walk, with no gentle levels left (SCR-2570)", () => {
    const bank = SHARED_BANKS.find((b) => b.gameType === "coffee-run");
    const levels = (bank?.puzzles ?? []) as readonly Levels["coffee-run"][];
    for (const l of levels) expect(l.obstacles.length, l.id).toBeGreaterThanOrEqual(10);
  });

  it("take a stapler heart for each miss, until the level cannot be won (SCR-2571)", () => {
    const level = { id: "s", difficulty: "easy", zoneWidth: 0.2, sweepSeconds: 2 } as const;
    const miss = { hit: false };
    // Three hits wanted in six presses: the fourth miss loses.
    expect(staplerHearts(level, [])).toBe(4);
    expect(staplerHearts(level, [{ hit: true }, miss])).toBe(3);
    expect(staplerHearts(level, [miss, miss, miss, miss])).toBe(0);
  });

  it("are what a world draws from unless it has its own of that difficulty", () => {
    const { files } = demoWorld();
    const own = drawLevels(files, "inbox-sort", "easy").map((p) => p.id);
    expect(own.every((id) => !/-\d\d$/.test(id))).toBe(true);
    const none = { ...files, puzzleBanks: [] };
    expect(drawLevels(none, "inbox-sort", "hard")).toHaveLength(10);
    expect(drawLevels(none, "inbox-sort")).toHaveLength(30);
  });

  it("stand in for extreme levels with less time, and can still be won (SCR-1990)", () => {
    const none = { ...demoWorld().files, puzzleBanks: [] };
    for (const bank of SHARED_BANKS) {
      const game = bank.gameType;
      const hard = drawLevels(none, game, "extreme");
      expect(hard, game).toEqual(drawLevels(none, game, "hard"));
      for (const level of hard) {
        const short = capSeconds(game, level, extremeSeconds(game, level, "extreme", undefined));
        expect(demand(game, short), level.id).toBeGreaterThan(demand(game, level) * 0.999);
        if (isMinigameType(game)) {
          const rules = GAMES[game];
          expect(rules.check(short as never), level.id).toBeUndefined();
          const answer = rules.solve(short as never);
          expect(rules.score(short as never, answer as never, false), level.id).toBe(1);
        }
      }
    }
    const level = drawLevels(none, "cable-connect", "hard")[0]!;
    const own = (level as { seconds: number }).seconds;
    expect(extremeSeconds("cable-connect", level, "extreme", undefined)).toBe(
      Math.round(own * 0.8),
    );
    expect(extremeSeconds("cable-connect", level, "hard", undefined)).toBeUndefined();
  });
});
