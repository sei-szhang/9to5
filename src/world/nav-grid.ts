import { BLOCKED_MASK, CellFlag, FlagGrid, cellIndex, inBounds, type Vec2 } from "../core";

/** A floor's occupancy grid in plan space (doc 07 §1). */
export class NavGrid {
  readonly flags: FlagGrid;

  constructor(
    readonly width: number,
    readonly height: number,
    /** Plan position of the grid's minimum corner. */
    readonly origin: Vec2,
    readonly cellM: number,
  ) {
    this.flags = new FlagGrid(width, height);
  }

  /** Cell containing a plan point (may be off the grid). */
  cellOf(p: Vec2): { x: number; y: number } {
    return {
      x: Math.floor((p[0] - this.origin[0]) / this.cellM),
      y: Math.floor((p[1] - this.origin[1]) / this.cellM),
    };
  }

  /** Plan position of a cell center. */
  center(x: number, y: number): Vec2 {
    return [this.origin[0] + (x + 0.5) * this.cellM, this.origin[1] + (y + 0.5) * this.cellM];
  }

  /** Flags at a plan point; off-grid reads as OUTSIDE. */
  flagsAt(p: Vec2): number {
    const c = this.cellOf(p);
    return this.flags.get(c.x, c.y);
  }

  /** True when the cell is on the grid and not blocked. */
  isOpen(x: number, y: number): boolean {
    return this.flags.isPassable(x, y);
  }

  /** True when the plan point lies in an unblocked cell. */
  isOpenAt(p: Vec2): boolean {
    const c = this.cellOf(p);
    return this.isOpen(c.x, c.y);
  }

  /** Index of (x, y), or -1 off the grid. */
  index(x: number, y: number): number {
    return inBounds(this, x, y) ? cellIndex(this, x, y) : -1;
  }

  /** True when the cell index is blocked. */
  isBlockedIndex(i: number): boolean {
    return ((this.flags.cells[i] ?? CellFlag.OUTSIDE) & BLOCKED_MASK) !== 0;
  }
}
