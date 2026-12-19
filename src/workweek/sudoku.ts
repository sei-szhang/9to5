/**
 * 6×6 Sudoku with 2-row by 3-column boxes (docs/workweek/minigames.md). Boards are 6 rows of 6
 * numbers; 0 is an empty cell.
 */
export const SUDOKU_SIZE = 6;
const BOX_ROWS = 2;
const BOX_COLS = 3;

/** A 6×6 board, rows of numbers; 0 is empty. */
export type Board = readonly (readonly number[])[];

/** The 18 groups (rows, columns, boxes) as cell lists. */
const GROUPS: readonly (readonly (readonly [number, number])[])[] = (() => {
  const groups: [number, number][][] = [];
  for (let i = 0; i < SUDOKU_SIZE; i += 1) {
    groups.push(Array.from({ length: SUDOKU_SIZE }, (_, j): [number, number] => [i, j]));
    groups.push(Array.from({ length: SUDOKU_SIZE }, (_, j): [number, number] => [j, i]));
  }
  for (let br = 0; br < SUDOKU_SIZE; br += BOX_ROWS) {
    for (let bc = 0; bc < SUDOKU_SIZE; bc += BOX_COLS) {
      const box: [number, number][] = [];
      for (let r = 0; r < BOX_ROWS; r += 1)
        for (let c = 0; c < BOX_COLS; c += 1) box.push([br + r, bc + c]);
      groups.push(box);
    }
  }
  return groups;
})();

const cell = (b: Board, r: number, c: number): number => b[r]?.[c] ?? 0;

/** True when every cell holds 1–6. */
export function isFilled(board: Board): boolean {
  return (
    board.length === SUDOKU_SIZE &&
    board.every((row) => row.length === SUDOKU_SIZE && row.every((v) => v >= 1 && v <= 6))
  );
}

/** True when the board is filled and every row, column and box holds 1–6 once. */
export function isSolved(board: Board): boolean {
  if (!isFilled(board)) return false;
  return GROUPS.every((g) => new Set(g.map(([r, c]) => cell(board, r, c))).size === SUDOKU_SIZE);
}

/** True when `givens` only has non-zero cells where `solution` has the same value. */
export function givensMatch(givens: Board, solution: Board): boolean {
  for (let r = 0; r < SUDOKU_SIZE; r += 1)
    for (let c = 0; c < SUDOKU_SIZE; c += 1) {
      const g = cell(givens, r, c);
      if (g !== 0 && g !== cell(solution, r, c)) return false;
    }
  return true;
}

/** Cells (row, column) that repeat a value in one of their groups: shown as conflicts. */
export function conflicts(board: Board): Set<string> {
  const out = new Set<string>();
  for (const g of GROUPS) {
    const seen = new Map<number, [number, number][]>();
    for (const [r, c] of g) {
      const v = cell(board, r, c);
      if (v !== 0) seen.set(v, [...(seen.get(v) ?? []), [r, c]]);
    }
    for (const cells of seen.values())
      if (cells.length > 1) for (const [r, c] of cells) out.add(`${String(r)},${String(c)}`);
  }
  return out;
}

/** A board with `value` (0 clears) at (r, c), unless that cell is a given. */
export function setCell(givens: Board, board: Board, r: number, c: number, value: number): Board {
  if (cell(givens, r, c) !== 0) return board;
  return board.map((row, i) => (i === r ? row.map((v, j) => (j === c ? value : v)) : row));
}

/** A copy of the givens, the starting board. */
export function startBoard(givens: Board): Board {
  return givens.map((row) => [...row]);
}
