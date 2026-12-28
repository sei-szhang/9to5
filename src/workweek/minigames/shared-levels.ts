/**
 * The shared levels (SCR-760): 10 easy, 10 medium and 10 hard of every minigame, built into the
 * game, so that a world only names a game and a difficulty. Made by
 * tools/make-minigame-levels.mjs; a world's own puzzle banks add to them.
 */
import type { Difficulty, PuzzleBank, WorldFiles, SudokuPuzzle } from "../types";
import cableConnect from "./levels/cable-connect.json";
import calendarTetris from "./levels/calendar-tetris.json";
import coffeeRun from "./levels/coffee-run.json";
import copierJam from "./levels/copier-jam.json";
import inboxSort from "./levels/inbox-sort.json";
import meetingMemory from "./levels/meeting-memory.json";
import spotTheTypo from "./levels/spot-the-typo.json";
import spreadsheetSum from "./levels/spreadsheet-sum.json";
import staplerTiming from "./levels/stapler-timing.json";
import sudoku4 from "./levels/sudoku-4x4.json";
import sudoku6 from "./levels/sudoku-6x6.json";
import { GAME_SECONDS } from "./rules";
import type { Levels, MinigameType } from "./types";

/** A level of any game. */
export type AnyLevel = SudokuPuzzle | Levels[MinigameType];

/** The shared banks, one per game type, in the order the games are listed. */
export const SHARED_BANKS: readonly PuzzleBank[] = [
  sudoku4,
  sudoku6,
  inboxSort,
  cableConnect,
  staplerTiming,
  spreadsheetSum,
  meetingMemory,
  copierJam,
  coffeeRun,
  spotTheTypo,
  calendarTetris,
] as unknown as readonly PuzzleBank[];

const levelsIn = (banks: readonly PuzzleBank[], gameType: string): readonly AnyLevel[] =>
  banks.filter((b) => b.gameType === gameType).flatMap((b) => b.puzzles);

/** The level a task names: the world's own, else the shared one. */
export function findLevel(f: WorldFiles, gameType: string, id: string): AnyLevel | undefined {
  return [...levelsIn(f.puzzleBanks, gameType), ...levelsIn(SHARED_BANKS, gameType)].find(
    (p) => p.id === id,
  );
}

/**
 * The levels a task can draw from: the world's own of that game and difficulty when it has any,
 * else the shared ones. There are no shared extreme levels: the hard ones stand in, played with
 * less time ({@link extremeSeconds}).
 */
export function drawLevels(
  f: WorldFiles,
  gameType: string,
  difficulty?: Difficulty,
): readonly AnyLevel[] {
  const fits = (p: AnyLevel): boolean => difficulty === undefined || p.difficulty === difficulty;
  const own = levelsIn(f.puzzleBanks, gameType).filter(fits);
  if (own.length > 0) return own;
  if (difficulty === "extreme") return drawLevels(f, gameType, "hard");
  return levelsIn(SHARED_BANKS, gameType).filter(fits);
}

/** The share of a level's time an extreme task leaves, when the level is not an extreme one. */
const EXTREME_TIME = 0.8;

/**
 * The time limit of a level for a task of `difficulty`: the task's own limit (`cap`), and for an
 * extreme task playing an easier level, at most {@link EXTREME_TIME} of the level's time.
 */
export function extremeSeconds(
  gameType: string,
  level: AnyLevel,
  difficulty: Difficulty | undefined,
  cap: number | undefined,
): number | undefined {
  if (difficulty !== "extreme" || level.difficulty === "extreme") return cap;
  const l = level as { readonly seconds?: number };
  const own =
    gameType === "inbox-sort"
      ? (level as unknown as Levels["inbox-sort"]).secondsPerEmail *
        (level as unknown as Levels["inbox-sort"]).emails.length
      : (l.seconds ?? GAME_SECONDS);
  const short = Math.round(own * EXTREME_TIME);
  return cap === undefined ? short : Math.min(cap, short);
}

/** The fastest an email may move when a task shortens Inbox Sort. */
const MIN_EMAIL_SECONDS = 1.2;
/** The least time per obstacle when a task shortens Coffee Run. */
const MIN_OBSTACLE_SECONDS = 0.6;

/** A level under a task's shorter time limit (`cap` seconds): only ever harder. */
export function capSeconds<T extends AnyLevel>(
  gameType: string,
  level: T,
  cap: number | undefined,
): T {
  if (cap === undefined) return level;
  if (gameType === "inbox-sort") {
    const l = level as unknown as Levels["inbox-sort"];
    const each = Math.max(MIN_EMAIL_SECONDS, cap / l.emails.length);
    return { ...level, secondsPerEmail: Math.min(l.secondsPerEmail, each) };
  }
  const own = (level as { readonly seconds?: number }).seconds;
  const floor =
    gameType === "coffee-run"
      ? Math.ceil(
          (level as unknown as Levels["coffee-run"]).obstacles.length * MIN_OBSTACLE_SECONDS,
        )
      : 0;
  const seconds = Math.max(floor, cap);
  return { ...level, seconds: own === undefined ? seconds : Math.min(own, seconds) };
}
