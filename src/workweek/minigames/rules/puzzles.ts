/** The sliding tiles, the typo hunt and the sum. */
import type { Levels } from "../types";

/** Wrong words Spot the Typo scores: typos marked after that many count for nothing. */
export const TYPO_MISSES = 3;

/** Emails Inbox Sort's help files for the player. */
export const INBOX_HELPED = 6;

// --- Copier Jam (3×3 slide puzzle, 0 is the gap) ------------------------------------------

const SOLVED = "123456780";

/** The board after sliding the tile at `at` into the gap; unchanged when it is not next to it. */
export function slide(tiles: readonly number[], at: number): number[] {
  const gap = tiles.indexOf(0);
  const near =
    Math.abs(Math.floor(at / 3) - Math.floor(gap / 3)) + Math.abs((at % 3) - (gap % 3)) === 1;
  const next = [...tiles];
  if (near) [next[gap], next[at]] = [next[at] ?? 0, 0];
  return next;
}

/** Whether the tiles are in order with the gap last. */
export const tilesSolved = (tiles: readonly number[]): boolean => tiles.join("") === SOLVED;

/** The shortest moves (tile positions) to solve a board; undefined when there is none. */
export function solveSlide(tiles: readonly number[]): number[] | undefined {
  const start = tiles.join("");
  const from = new Map<string, { prev: string; move: number } | undefined>([[start, undefined]]);
  let frontier = [start];
  while (frontier.length > 0 && !from.has(SOLVED)) {
    const next: string[] = [];
    for (const state of frontier) {
      const board = Array.from(state, Number);
      const gap = board.indexOf(0);
      for (const at of [gap - 3, gap + 3, gap - 1, gap + 1]) {
        if (at < 0 || at > 8) continue;
        const after = slide(board, at).join("");
        if (after === state || from.has(after)) continue;
        from.set(after, { prev: state, move: at });
        next.push(after);
      }
    }
    frontier = next;
  }
  if (!from.has(SOLVED)) return undefined;
  const moves: number[] = [];
  for (let s = from.get(SOLVED); s; s = from.get(s.prev)) moves.unshift(s.move);
  return moves;
}

// --- Spot the Typo -------------------------------------------------------------------------

/** The memo split at spaces, the words the player can click. */
export const memoWords = (memo: string): string[] => memo.split(/\s+/).filter(Boolean);

const bare = (w: string): string => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

/** Indices of the words that are typos. */
export function typoIndices(level: Levels["spot-the-typo"]): number[] {
  return memoWords(level.memo).flatMap((w, i) => (level.typos.includes(bare(w)) ? [i] : []));
}

// --- Spreadsheet Sum -----------------------------------------------------------------------

/** Every choice of `pick` cell indices that adds up to the target. */
export function sumChoices(
  round: Levels["spreadsheet-sum"]["rounds"][number],
  pick = 2,
): number[][] {
  const out: number[][] = [];
  const add = (from: number, chosen: number[], sum: number): void => {
    if (chosen.length === pick) {
      if (sum === round.target) out.push(chosen);
      return;
    }
    for (let i = from; i < round.cells.length; i += 1)
      add(i + 1, [...chosen, i], sum + (round.cells[i] ?? 0));
  };
  add(0, [], 0);
  return out;
}
