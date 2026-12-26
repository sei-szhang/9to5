import type { Rng } from "../core";
import type { Board } from "./sudoku";

/** Cooldown after any hint, in in-game minutes, when the scenario sets none (4 h). */
export const DEFAULT_HELP_COOLDOWN_MINUTES = 240;

/** Share of the empty cells a Sudoku help fills in ("most of the board"). */
const SUDOKU_HELP_SHARE = 0.75;

/** Wrong choices to hide: about half, but at least one wrong choice stays visible. */
export function eliminationCount(wrongLeft: number): number {
  if (wrongLeft < 2) return 0;
  return Math.min(wrongLeft - 1, Math.ceil(wrongLeft / 2));
}

/** Picks which of the still-visible wrong choice ids to hide. */
export function pickEliminations(
  wrongIds: readonly string[],
  rng: Rng,
  count = eliminationCount(wrongIds.length),
): string[] {
  const pool = [...wrongIds];
  const out: string[] = [];
  for (let n = Math.min(count, pool.length); n > 0; n -= 1) {
    out.push(...pool.splice(rng.int(0, pool.length - 1), 1));
  }
  return out;
}

/**
 * Hook for the reputation question: a random amount (0.05 to 0.25) by which help raises the
 * probability of the positive outcome. Called by `WorkWeekRun.helpPrompt` (SCR-080).
 */
export function reputationHelpBoost(rng: Rng): number {
  return 0.05 + rng.int(0, 20) / 100;
}

/** Raises a probability by `boost`, never above 0.95. */
export function boostedProbability(p: number, boost: number): number {
  return Math.min(0.95, Math.max(p, p + boost));
}

/**
 * Fills most of a Sudoku: about three quarters of the cells that are empty or wrong get the
 * solution's value, the rest stay as they were, but at least one (and on small boards exactly
 * one) stays open so the player still finishes it. Correct entries are kept.
 */
export function solveMost(
  board: Board,
  solution: Board,
  rng: Rng,
  share = SUDOKU_HELP_SHARE,
): Board {
  const todo: [number, number][] = [];
  const n = solution.length;
  for (let r = 0; r < n; r += 1)
    for (let c = 0; c < n; c += 1) if (board[r]?.[c] !== solution[r]?.[c]) todo.push([r, c]);
  const keep = Math.min(todo.length, Math.max(1, todo.length - Math.ceil(todo.length * share)));
  const fill = [...todo];
  for (let i = 0; i < keep; i += 1) fill.splice(rng.int(0, fill.length - 1), 1);
  const next = board.map((row) => [...row]);
  for (const [r, c] of fill) {
    const row = next[r];
    if (row) row[c] = solution[r]?.[c] ?? 0;
  }
  return next;
}
