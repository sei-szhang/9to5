import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  BLOCKED_MASK,
  CellFlag,
  FlagGrid,
  cellIndex,
  cellX,
  cellY,
  distanceTransform,
  inBounds,
} from "./index";

describe("FlagGrid (doc 03 §8)", () => {
  it("stores flags row-major and treats off-grid cells as OUTSIDE", () => {
    const grid = new FlagGrid(4, 3);
    grid.set(1, 2, CellFlag.WALKABLE);
    grid.add(1, 2, CellFlag.DOOR);
    expect(grid.get(1, 2)).toBe(CellFlag.WALKABLE | CellFlag.DOOR);
    expect(grid.cells[cellIndex(grid, 1, 2)]).toBe(CellFlag.WALKABLE | CellFlag.DOOR);
    expect(grid.get(-1, 0)).toBe(CellFlag.OUTSIDE);
    grid.set(9, 9, CellFlag.WALL);
    expect(cellX(grid, 9)).toBe(1);
    expect(cellY(grid, 9)).toBe(2);
    expect(inBounds(grid, 4, 0)).toBe(false);
  });

  it("FR-MOV-02 treats walls, obstacles, restricted and outside cells as blocked", () => {
    const grid = new FlagGrid(5, 1);
    const flags = [
      CellFlag.WALKABLE,
      CellFlag.WALL,
      CellFlag.OBSTACLE,
      CellFlag.RESTRICTED,
      CellFlag.OUTSIDE,
    ];
    flags.forEach((f, x) => {
      grid.set(x, 0, f);
    });
    expect([0, 1, 2, 3, 4].map((x) => grid.isPassable(x, 0))).toEqual([
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(BLOCKED_MASK & CellFlag.DOOR).toBe(0);
    expect(grid.isPassable(7, 0)).toBe(false);
  });

  it("rejects invalid sizes and cell arrays", () => {
    expect(() => new FlagGrid(0, 3)).toThrow(RangeError);
    expect(() => new FlagGrid(2, 2, new Uint8Array(3))).toThrow(RangeError);
  });
});

describe("distanceTransform (clearance map, doc 08 §5)", () => {
  it("computes exact Euclidean distances to the nearest blocked cell", () => {
    const shape = { width: 5, height: 5 };
    const d = distanceTransform(shape, (i) => i === cellIndex(shape, 0, 0));
    expect(d[cellIndex(shape, 0, 0)]).toBe(0);
    expect(d[cellIndex(shape, 3, 0)]).toBe(3);
    expect(d[cellIndex(shape, 3, 4)]).toBeCloseTo(5, 6);
  });

  it("returns Infinity when nothing is blocked", () => {
    expect(
      [...distanceTransform({ width: 3, height: 2 }, () => false)].every((v) => v === Infinity),
    ).toBe(true);
  });

  it("matches brute force on random grids (property)", () => {
    fc.assert(
      fc.property(fc.array(fc.boolean(), { minLength: 48, maxLength: 48 }), (blocked) => {
        const shape = { width: 8, height: 6 };
        const d = distanceTransform(shape, (i) => blocked[i] === true);
        for (let i = 0; i < 48; i += 1) {
          let best = Infinity;
          for (let j = 0; j < 48; j += 1) {
            if (blocked[j])
              best = Math.min(
                best,
                Math.hypot((i % 8) - (j % 8), Math.floor(i / 8) - Math.floor(j / 8)),
              );
          }
          expect(d[i]).toBeCloseTo(best, 5);
        }
      }),
      { numRuns: 60 },
    );
  });
});
