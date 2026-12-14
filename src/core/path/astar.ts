import { PATH_CONFIG } from "../config/app-config";
import { cellCount, cellIndex, cellX, cellY, inBounds, type GridShape } from "../grid/grid";
import { domainError, err, ok, type Result } from "../result";
import { OpenSet } from "./open-set";

/** Options for {@link findPath}. */
export interface PathOptions {
  /** Maximum expanded nodes before giving up (doc 08 §5: 250,000). */
  readonly maxNodes?: number;
}

/** Grid cell coordinates. */
export interface Cell {
  readonly x: number;
  readonly y: number;
}

/** A found path: cells from start to goal inclusive, and its octile length in cells. */
export interface GridPath {
  readonly cells: readonly Cell[];
  readonly cost: number;
  readonly expanded: number;
}

const SQRT2 = Math.SQRT2;
/** 8 neighbor offsets, orthogonal first so the order is fixed (determinism). */
const NEIGHBORS: readonly (readonly [number, number])[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
];

/** Octile distance between two cells. */
export function octile(a: Cell, b: Cell): number {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  return Math.max(dx, dy) + (SQRT2 - 1) * Math.min(dx, dy);
}

/**
 * A* on an 8-connected grid with octile costs and no corner cutting (doc 08 §5).
 * One-off convenience; callers that search repeatedly keep a {@link PathFinder}.
 * Errors: `PATH_START_BLOCKED`, `PATH_GOAL_BLOCKED`, `PATH_NONE`, `PATH_NODE_LIMIT`.
 */
export function findPath(
  shape: GridShape,
  passable: (x: number, y: number) => boolean,
  start: Cell,
  goal: Cell,
  options: PathOptions = {},
): Result<GridPath> {
  return new PathFinder(shape).find(passable, start, goal, options);
}

/** Passability cache values (valid only for the current generation). */
const FREE = 1;
const BLOCKED = 2;

/**
 * Reusable A* search with Jump Point Search pruning for one grid shape. Buffers are allocated once and invalidated per query by
 * a generation stamp, so a query costs only the cells it touches (doc 08 §5: < 10 ms).
 */
export class PathFinder {
  private readonly width: number;
  private readonly height: number;
  private readonly g: Float64Array;
  private readonly came: Int32Array;
  /** Generation in which g/came of a cell were written. */
  private readonly seen: Uint32Array;
  /** Generation in which a cell was closed. */
  private readonly closedIn: Uint32Array;
  /** Generation in which `free` was evaluated, and its value. */
  private readonly freeIn: Uint32Array;
  private readonly free: Uint8Array;
  private readonly open = new OpenSet();
  /** Scratch buffers for up to 8 search directions. */
  private readonly dirX = new Int8Array(8);
  private readonly dirY = new Int8Array(8);
  private dirCount = 0;
  private generation = 0;
  private passable: (x: number, y: number) => boolean = () => false;
  private goalX = 0;
  private goalY = 0;

  constructor(shape: GridShape) {
    const size = cellCount(shape);
    this.width = shape.width;
    this.height = shape.height;
    this.g = new Float64Array(size);
    this.came = new Int32Array(size);
    this.seen = new Uint32Array(size);
    this.closedIn = new Uint32Array(size);
    this.freeIn = new Uint32Array(size);
    this.free = new Uint8Array(size);
  }

  /** Finds a path from `start` to `goal` over cells where `passable` is true. */
  find(
    passable: (x: number, y: number) => boolean,
    start: Cell,
    goal: Cell,
    options: PathOptions = {},
  ): Result<GridPath> {
    this.begin(passable, goal);
    if (!this.isFree(start.x, start.y)) {
      return err(domainError("PATH_START_BLOCKED", "The start cell is not passable."));
    }
    if (!this.isFree(goal.x, goal.y)) {
      return err(domainError("PATH_GOAL_BLOCKED", "The goal cell is not passable."));
    }
    return this.search(start, options.maxNodes ?? PATH_CONFIG.astarMaxNodes);
  }

  private begin(passable: (x: number, y: number) => boolean, goal: Cell): void {
    this.generation += 1;
    if (this.generation === 0xffffffff) this.resetStamps();
    this.passable = passable;
    this.goalX = goal.x;
    this.goalY = goal.y;
  }

  private resetStamps(): void {
    this.seen.fill(0);
    this.closedIn.fill(0);
    this.freeIn.fill(0);
    this.generation = 1;
  }

  private search(start: Cell, maxNodes: number): Result<GridPath> {
    const startIndex = start.y * this.width + start.x;
    const goalIndex = this.goalY * this.width + this.goalX;
    this.write(startIndex, 0, -1);
    const h = this.heuristic(start.x, start.y);
    this.open.clear();
    this.open.push(startIndex, h, h);
    let expanded = 0;
    for (let current = this.open.pop(); current !== -1; current = this.open.pop()) {
      if (this.closedIn[current] === this.generation) continue;
      if (current === goalIndex) {
        const cells = reconstruct({ width: this.width, height: this.height }, this.came, goalIndex);
        return ok({ cells, cost: this.g[goalIndex] ?? 0, expanded });
      }
      this.closedIn[current] = this.generation;
      expanded += 1;
      if (expanded > maxNodes)
        return err(domainError("PATH_NODE_LIMIT", `Search stopped after ${maxNodes} nodes.`));
      this.expand(current);
    }
    return err(domainError("PATH_NONE", "No path exists between the two cells."));
  }

  /** Jump Point Search successors of a closed jump point (Harabor & Grastien, no corner cutting). */
  private expand(index: number): void {
    const cx = index % this.width;
    const cy = (index - cx) / this.width;
    const base = this.g[index] ?? Infinity;
    const count = this.directions(index, cx, cy);
    for (let k = 0; k < count; k += 1) {
      const jp = this.jump(
        cx + (this.dirX[k] ?? 0),
        cy + (this.dirY[k] ?? 0),
        this.dirX[k] ?? 0,
        this.dirY[k] ?? 0,
      );
      if (jp === -1 || this.closedIn[jp] === this.generation) continue;
      const jx = jp % this.width;
      const jy = (jp - jx) / this.width;
      const tentative = base + octileXY(cx, cy, jx, jy);
      const known = this.seen[jp] === this.generation ? (this.g[jp] ?? Infinity) : Infinity;
      if (tentative >= known) continue;
      this.write(jp, tentative, index);
      const h = this.heuristic(jx, jy);
      this.open.push(jp, tentative + h, h);
    }
  }

  /**
   * Fills `dirX/dirY` with the directions to search from a jump point: all legal moves at the
   * start, otherwise the natural and forced neighbors for the direction of arrival.
   */
  private directions(index: number, x: number, y: number): number {
    this.dirCount = 0;
    const parent = this.came[index] ?? -1;
    if (parent === -1) {
      for (const [dx, dy] of NEIGHBORS) if (this.canStep(x, y, dx, dy)) this.addDirection(dx, dy);
      return this.dirCount;
    }
    const px = parent % this.width;
    const dx = Math.sign(x - px);
    const dy = Math.sign(y - (parent - px) / this.width);
    if (dx !== 0 && dy !== 0) this.diagonalDirections(x, y, dx, dy);
    else if (dx !== 0)
      this.straightDirections(
        this.isFree(x + dx, y),
        this.isFree(x, y + 1),
        this.isFree(x, y - 1),
        dx,
        0,
      );
    else
      this.straightDirections(
        this.isFree(x, y + dy),
        this.isFree(x + 1, y),
        this.isFree(x - 1, y),
        0,
        dy,
      );
    return this.dirCount;
  }

  private diagonalDirections(x: number, y: number, dx: number, dy: number): void {
    const vertical = this.isFree(x, y + dy);
    const horizontal = this.isFree(x + dx, y);
    if (vertical) this.addDirection(0, dy);
    if (horizontal) this.addDirection(dx, 0);
    if (vertical && horizontal) this.addDirection(dx, dy);
  }

  /**
   * Arrival along an axis (dx, dy). `sideA`/`sideB` are the free states of the two perpendicular
   * neighbors (+1 and −1 on the other axis).
   */
  private straightDirections(
    ahead: boolean,
    sideA: boolean,
    sideB: boolean,
    dx: number,
    dy: number,
  ): void {
    const px = dy === 0 ? 0 : 1;
    const py = dx === 0 ? 0 : 1;
    if (ahead) this.addDirection(dx, dy);
    if (ahead && sideA) this.addDirection(dx + px, dy + py);
    if (ahead && sideB) this.addDirection(dx - px, dy - py);
    if (sideA) this.addDirection(px, py);
    if (sideB) this.addDirection(-px, -py);
  }

  private addDirection(dx: number, dy: number): void {
    this.dirX[this.dirCount] = dx;
    this.dirY[this.dirCount] = dy;
    this.dirCount += 1;
  }

  /** Walks from (x, y) in direction (dx, dy) until a jump point (returns its index) or a dead end (−1). */
  private jump(startX: number, startY: number, dx: number, dy: number): number {
    let x = startX;
    let y = startY;
    for (;;) {
      if (!this.isFree(x, y)) return -1;
      if (x === this.goalX && y === this.goalY) return y * this.width + x;
      if (dx !== 0 && dy !== 0) {
        if (this.jump(x + dx, y, dx, 0) !== -1 || this.jump(x, y + dy, 0, dy) !== -1)
          return y * this.width + x;
        if (!this.isFree(x + dx, y) || !this.isFree(x, y + dy)) return -1;
      } else if (this.hasForcedNeighbor(x, y, dx, dy)) {
        return y * this.width + x;
      }
      x += dx;
      y += dy;
    }
  }

  /** Straight moves: a side cell opens up where the cell behind it was blocked. */
  private hasForcedNeighbor(x: number, y: number, dx: number, dy: number): boolean {
    if (dx !== 0) {
      return (
        (this.isFree(x, y - 1) && !this.isFree(x - dx, y - 1)) ||
        (this.isFree(x, y + 1) && !this.isFree(x - dx, y + 1))
      );
    }
    return (
      (this.isFree(x - 1, y) && !this.isFree(x - 1, y - dy)) ||
      (this.isFree(x + 1, y) && !this.isFree(x + 1, y - dy))
    );
  }

  private write(index: number, g: number, from: number): void {
    this.g[index] = g;
    this.came[index] = from;
    this.seen[index] = this.generation;
  }

  /** Octile distance to the goal. */
  private heuristic(x: number, y: number): number {
    const dx = Math.abs(x - this.goalX);
    const dy = Math.abs(y - this.goalY);
    return dx > dy ? dx + (SQRT2 - 1) * dy : dy + (SQRT2 - 1) * dx;
  }

  /** True when moving by (dx, dy) stays on passable cells without cutting a corner. */
  private canStep(cx: number, cy: number, dx: number, dy: number): boolean {
    if (!this.isFree(cx + dx, cy + dy)) return false;
    return dx === 0 || dy === 0 || (this.isFree(cx + dx, cy) && this.isFree(cx, cy + dy));
  }

  /** Passability, evaluated at most once per cell and query. */
  private isFree(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return false;
    const i = y * this.width + x;
    if (this.freeIn[i] !== this.generation) {
      this.free[i] = this.passable(x, y) ? FREE : BLOCKED;
      this.freeIn[i] = this.generation;
    }
    return this.free[i] === FREE;
  }
}

/** Follows `came` links back from the goal and fills in the cells between jump points. */
function reconstruct(shape: GridShape, came: Int32Array, goalIndex: number): Cell[] {
  const jumpPoints: Cell[] = [];
  for (let i = goalIndex; i !== -1; i = came[i] ?? -1)
    jumpPoints.push({ x: cellX(shape, i), y: cellY(shape, i) });
  jumpPoints.reverse();
  const cells: Cell[] = jumpPoints.slice(0, 1);
  for (let k = 1; k < jumpPoints.length; k += 1) {
    const to = jumpPoints[k];
    let at = cells[cells.length - 1];
    while (to && at && (at.x !== to.x || at.y !== to.y)) {
      at = { x: at.x + Math.sign(to.x - at.x), y: at.y + Math.sign(to.y - at.y) };
      cells.push(at);
    }
  }
  return cells;
}

/** Octile distance between two cells given as coordinates. */
function octileXY(ax: number, ay: number, bx: number, by: number): number {
  const dx = Math.abs(ax - bx);
  const dy = Math.abs(ay - by);
  return dx > dy ? dx + (SQRT2 - 1) * dy : dy + (SQRT2 - 1) * dx;
}

/**
 * Nearest passable cell to `from` within `maxRadiusCells` (Chebyshev rings, breadth-first),
 * used for target adjustment when a click lands in a wall (doc 08 §5). Ties go to the lower
 * Euclidean distance, then the lower cell index.
 */
export function nearestPassable(
  shape: GridShape,
  passable: (x: number, y: number) => boolean,
  from: Cell,
  maxRadiusCells: number,
): Cell | undefined {
  for (let r = 0; r <= maxRadiusCells; r += 1) {
    let best: Cell | undefined;
    let bestScore = Infinity;
    for (let y = from.y - r; y <= from.y + r; y += 1) {
      for (let x = from.x - r; x <= from.x + r; x += 1) {
        const onRing = Math.max(Math.abs(x - from.x), Math.abs(y - from.y)) === r;
        if (!onRing || !inBounds(shape, x, y) || !passable(x, y)) continue;
        const score = Math.hypot(x - from.x, y - from.y) * size(shape) + cellIndex(shape, x, y);
        if (score < bestScore) {
          bestScore = score;
          best = { x, y };
        }
      }
    }
    if (best) return best;
  }
  return undefined;
}

function size(shape: GridShape): number {
  return cellCount(shape) + 1;
}
