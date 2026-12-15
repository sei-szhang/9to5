/** Size of a row-major grid. Cell index = y · width + x. */
export interface GridShape {
  readonly width: number;
  readonly height: number;
}

/** Cell flags of a navigation grid (doc 03 §8). Bit flags; a cell can carry several. */
export const CellFlag = {
  WALKABLE: 1,
  WALL: 2,
  OBSTACLE: 4,
  RESTRICTED: 8,
  OUTSIDE: 16,
  DOOR: 32,
  /** Inside a connector's interaction circle (doc 07 §1). Passable. */
  CONNECTOR: 64,
} as const;

/** Flags that make a cell impassable (doc 08 §4). */
export const BLOCKED_MASK =
  CellFlag.WALL | CellFlag.OBSTACLE | CellFlag.RESTRICTED | CellFlag.OUTSIDE;

/** Cell index of (x, y). */
export function cellIndex(shape: GridShape, x: number, y: number): number {
  return y * shape.width + x;
}

/** Column of a cell index. */
export function cellX(shape: GridShape, index: number): number {
  return index % shape.width;
}

/** Row of a cell index. */
export function cellY(shape: GridShape, index: number): number {
  return Math.floor(index / shape.width);
}

/** True when (x, y) lies on the grid. */
export function inBounds(shape: GridShape, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < shape.width && y < shape.height;
}

/** Number of cells. */
export function cellCount(shape: GridShape): number {
  return shape.width * shape.height;
}

/** Row-major 8-bit flag grid. */
export class FlagGrid implements GridShape {
  readonly cells: Uint8Array;

  constructor(
    readonly width: number,
    readonly height: number,
    cells?: Uint8Array,
  ) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
      throw new RangeError(`Invalid grid size ${width}×${height}`);
    }
    this.cells = cells ?? new Uint8Array(width * height);
    if (this.cells.length !== width * height)
      throw new RangeError("Cell array has the wrong length");
  }

  /** Flags at (x, y); cells outside the grid read as OUTSIDE. */
  get(x: number, y: number): number {
    return inBounds(this, x, y) ? (this.cells[cellIndex(this, x, y)] ?? 0) : CellFlag.OUTSIDE;
  }

  /** Replaces the flags at (x, y). */
  set(x: number, y: number, flags: number): void {
    if (inBounds(this, x, y)) this.cells[cellIndex(this, x, y)] = flags;
  }

  /** Adds flags at (x, y). */
  add(x: number, y: number, flags: number): void {
    this.set(x, y, this.get(x, y) | flags);
  }

  /** True when the cell is on the grid and carries none of the blocked flags. */
  isPassable(x: number, y: number): boolean {
    return inBounds(this, x, y) && ((this.cells[cellIndex(this, x, y)] ?? 0) & BLOCKED_MASK) === 0;
  }
}
