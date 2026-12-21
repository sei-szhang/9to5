/**
 * Small Sudoku boards (docs/workweek/minigames.md): 4×4 with 2×2 boxes (the default, solvable in
 * well under 30 seconds) and 6×6 with 2-row by 3-column boxes. The size comes from the board
 * itself. Boards are rows of numbers; 0 is an empty cell.
 */
export const SUDOKU_SIZES = [4, 6] as const;

/** A board, rows of numbers; 0 is empty. */
export type Board = readonly (readonly number[])[];

/** Rows and columns per box for a supported size (4 → 2×2, 6 → 2×3), else undefined. */
export function boxShape(size: number): { rows: number; cols: number } | undefined {
  if (size === 4) return { rows: 2, cols: 2 };
  if (size === 6) return { rows: 2, cols: 3 };
  return undefined;
}

/** The game type string of a board size, e.g. `sudoku-4x4`. */
export function gameTypeOf(size: number): string {
  return `sudoku-${String(size)}x${String(size)}`;
}

/** The board size of a game type (`sudoku-4x4` → 4), or undefined when it is not supported. */
export function sizeOfGameType(gameType: string): number | undefined {
  return SUDOKU_SIZES.find((n) => gameTypeOf(n) === gameType);
}

/** The groups (rows, columns, boxes) of a `size`×`size` board as cell lists. */
function groupsOf(size: number): readonly (readonly (readonly [number, number])[])[] {
  const shape = boxShape(size);
  if (!shape) return [];
  const groups: [number, number][][] = [];
  for (let i = 0; i < size; i += 1) {
    groups.push(Array.from({ length: size }, (_, j): [number, number] => [i, j]));
    groups.push(Array.from({ length: size }, (_, j): [number, number] => [j, i]));
  }
  for (let br = 0; br < size; br += shape.rows) {
    for (let bc = 0; bc < size; bc += shape.cols) {
      const box: [number, number][] = [];
      for (let r = 0; r < shape.rows; r += 1)
        for (let c = 0; c < shape.cols; c += 1) box.push([br + r, bc + c]);
      groups.push(box);
    }
  }
  return groups;
}

/** The size of a square board (its row count). */
export const sizeOf = (board: Board): number => board.length;

const cell = (b: Board, r: number, c: number): number => b[r]?.[c] ?? 0;

/** True when the board is square and every cell holds 1 to its size. */
export function isFilled(board: Board): boolean {
  const n = sizeOf(board);
  return n > 0 && board.every((row) => row.length === n && row.every((v) => v >= 1 && v <= n));
}

/** True when the board is filled and every row, column and box holds 1 to the size once. */
export function isSolved(board: Board): boolean {
  const n = sizeOf(board);
  if (!boxShape(n) || !isFilled(board)) return false;
  return groupsOf(n).every((g) => new Set(g.map(([r, c]) => cell(board, r, c))).size === n);
}

/** True when `givens` only has non-zero cells where `solution` has the same value. */
export function givensMatch(givens: Board, solution: Board): boolean {
  const n = sizeOf(solution);
  if (sizeOf(givens) !== n) return false;
  for (let r = 0; r < n; r += 1)
    for (let c = 0; c < n; c += 1) {
      const g = cell(givens, r, c);
      if (g !== 0 && g !== cell(solution, r, c)) return false;
    }
  return true;
}

/** Cells (row, column) that repeat a value in one of their groups: shown as conflicts. */
export function conflicts(board: Board): Set<string> {
  const out = new Set<string>();
  for (const g of groupsOf(sizeOf(board))) {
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
