import { describe, expect, it } from "vitest";
import { Rng } from "../core";
import { solveMost } from "./help";
import {
  boxShape,
  conflicts,
  givensMatch,
  isFilled,
  isSolved,
  setCell,
  sizeOfGameType,
  startBoard,
} from "./sudoku";

const SOLUTION_4 = [
  [1, 2, 3, 4],
  [3, 4, 1, 2],
  [2, 1, 4, 3],
  [4, 3, 2, 1],
];
const SOLUTION_6 = [
  [3, 4, 5, 2, 1, 6],
  [1, 6, 2, 5, 3, 4],
  [4, 2, 3, 1, 6, 5],
  [6, 5, 1, 3, 4, 2],
  [5, 3, 6, 4, 2, 1],
  [2, 1, 4, 6, 5, 3],
];

describe("sudoku", () => {
  it("knows the supported sizes and their boxes", () => {
    expect(sizeOfGameType("sudoku-4x4")).toBe(4);
    expect(sizeOfGameType("sudoku-6x6")).toBe(6);
    expect(sizeOfGameType("sudoku-9x9")).toBeUndefined();
    expect(boxShape(4)).toEqual({ rows: 2, cols: 2 });
    expect(boxShape(6)).toEqual({ rows: 2, cols: 3 });
    expect(boxShape(5)).toBeUndefined();
  });

  it("validates 4x4 grids by rows, columns and 2x2 boxes", () => {
    expect(isSolved(SOLUTION_4)).toBe(true);
    expect(isSolved(SOLUTION_6)).toBe(true);
    const badBox = [
      [1, 2, 3, 4],
      [2, 1, 4, 3],
      [3, 4, 1, 2],
      [4, 3, 2, 1],
    ];
    expect(isFilled(badBox)).toBe(true);
    expect(isSolved(badBox)).toBe(false); // columns repeat nothing but the first box does not hold 1-4
    expect(isSolved([[1, 2, 3, 4, 5, 6]])).toBe(false);
    expect(
      isFilled([
        [1, 2],
        [3, 5],
      ]),
    ).toBe(false);
  });

  it("flags 4x4 conflicts and keeps givens fixed", () => {
    const givens = [
      [1, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ];
    const board = setCell(givens, startBoard(givens), 1, 1, 1); // same box as the 1 at (0,0)
    expect([...conflicts(board)].sort()).toEqual(["0,0", "1,1"]);
    expect(setCell(givens, board, 0, 0, 2)).toBe(board);
    expect(givensMatch(givens, SOLUTION_4)).toBe(true);
    expect(givensMatch([[2, 0, 0, 0], ...givens.slice(1)], SOLUTION_4)).toBe(false);
  });

  it("help fills all but one blank of a 4x4 board and keeps correct entries", () => {
    const givens = [
      [1, 0, 3, 4],
      [3, 4, 0, 0],
      [2, 0, 4, 3],
      [4, 3, 0, 1],
    ];
    const filled = solveMost(startBoard(givens), SOLUTION_4, new Rng(3));
    const left = filled.flat().filter((v) => v === 0).length;
    expect(left).toBe(1);
    expect(conflicts(filled).size).toBe(0);
    const wrong = setCell(givens, startBoard(givens), 0, 1, 4);
    expect(
      solveMost(wrong, SOLUTION_4, new Rng(1))
        .flat()
        .filter((v, i) => v !== SOLUTION_4.flat()[i]).length,
    ).toBe(1);
  });
});
