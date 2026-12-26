import { describe, expect, it } from "vitest";
import { BLOCKED_MASK, CellFlag, FlagGrid, cellIndex, cellX, cellY, inBounds } from "./index";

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

  it("FR-MOV-02 treats walls, obstacles and outside cells as blocked", () => {
    const grid = new FlagGrid(4, 1);
    const flags = [CellFlag.WALKABLE, CellFlag.WALL, CellFlag.OBSTACLE, CellFlag.OUTSIDE];
    flags.forEach((f, x) => {
      grid.set(x, 0, f);
    });
    expect([0, 1, 2, 3].map((x) => grid.isPassable(x, 0))).toEqual([true, false, false, false]);
    expect(BLOCKED_MASK & CellFlag.DOOR).toBe(0);
    expect(grid.isPassable(7, 0)).toBe(false);
  });

  it("rejects invalid sizes and cell arrays", () => {
    expect(() => new FlagGrid(0, 3)).toThrow(RangeError);
    expect(() => new FlagGrid(2, 2, new Uint8Array(3))).toThrow(RangeError);
  });
});
