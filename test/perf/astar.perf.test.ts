import { describe, expect, it } from "vitest";
import { CellFlag, FlagGrid, PathFinder } from "../../src/core";
import { medianMs } from "./timing";

/** Budget per query (doc 08 §5, doc 10 §3). */
const ASTAR_BUDGET_MS = 10;
const WIDTH = 400;
const HEIGHT = 280;

/**
 * A 400 × 280-cell office floor (≈ 1,600 × 1,100 px at typical scale): a perimeter corridor and
 * a central corridor, with rows of 20-cell-wide rooms, each with one door to a corridor.
 */
function officeFloor(): FlagGrid {
  const grid = new FlagGrid(WIDTH, HEIGHT);
  grid.cells.fill(CellFlag.WALKABLE);
  const wall = (x: number, y: number): void => {
    grid.set(x, y, CellFlag.WALL);
  };
  for (let x = 0; x < WIDTH; x += 1) {
    wall(x, 0);
    wall(x, HEIGHT - 1);
    for (const y of [20, 125, 155, 259]) if (x > 20 && x < WIDTH - 20 && x % 20 !== 10) wall(x, y);
  }
  for (let y = 0; y < HEIGHT; y += 1) {
    wall(0, y);
    wall(WIDTH - 1, y);
  }
  for (let x = 20; x <= WIDTH - 20; x += 20) {
    for (let y = 20; y <= 125; y += 1) wall(x, y);
    for (let y = 155; y <= 259; y += 1) wall(x, y);
  }
  return grid;
}

/** Nine full-height walls with one gap each: a worst case that forces a long serpentine search. */
function serpentine(): FlagGrid {
  const grid = new FlagGrid(WIDTH, HEIGHT);
  grid.cells.fill(CellFlag.WALKABLE);
  for (let x = 20; x < WIDTH; x += 40)
    for (let y = 0; y < HEIGHT; y += 1) if (y % 70 <= 60) grid.set(x, y, CellFlag.WALL);
  return grid;
}

function timeQuery(
  grid: FlagGrid,
  from: { x: number; y: number },
  to: { x: number; y: number },
): { ms: number; expanded: number } {
  const finder = new PathFinder(grid);
  const passable = (x: number, y: number): boolean => grid.isPassable(x, y);
  let expanded = 0;
  const ms = medianMs(() => {
    const result = finder.find(passable, from, to);
    if (!result.ok) throw new Error(result.error.message);
    expanded = result.value.expanded;
  });
  return { ms, expanded };
}

describe("A* performance (doc 08 §5: < 10 ms per query)", () => {
  it("office floor: room in one corner to a room in the opposite corner", () => {
    const { ms, expanded } = timeQuery(officeFloor(), { x: 25, y: 30 }, { x: 375, y: 250 });
    console.log(`office floor: median ${ms.toFixed(2)} ms, ${expanded} nodes expanded`);
    expect(ms).toBeLessThan(ASTAR_BUDGET_MS);
  });

  it("serpentine worst case is reported, not asserted", () => {
    const { ms, expanded } = timeQuery(serpentine(), { x: 1, y: 1 }, { x: 398, y: 278 });
    console.log(`serpentine: median ${ms.toFixed(2)} ms, ${expanded} nodes expanded`);
    expect(expanded).toBeGreaterThan(0);
  });
});
