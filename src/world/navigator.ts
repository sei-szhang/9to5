import {
  PATH_CONFIG,
  PathFinder,
  domainError,
  err,
  nearestPassable,
  ok,
  type Cell,
  type Result,
  type Vec2,
} from "../core";
import type { FloorModel } from "./floor-model";

/** A smoothed path in plan meters, from the start to the (possibly adjusted) target. */
export interface NavPath {
  readonly waypoints: readonly Vec2[];
  /** The target actually used (moved out of walls by up to 2 m, doc 08 §5). */
  readonly target: Vec2;
  readonly lengthM: number;
}

/**
 * Pathfinding for one agent radius on one floor (doc 08 §5): clearance-aware A*, target
 * adjustment and string-pulling with a clearance line-of-sight test.
 */
export class Navigator {
  private readonly finder: PathFinder;
  private readonly passableCell: (x: number, y: number) => boolean;
  /** Cells the full circle fits around; smoothing uses these so shortcuts never scrape walls. */
  private readonly roomyCell: (x: number, y: number) => boolean;

  constructor(
    readonly model: FloorModel,
    readonly radius: number = model.config.agentRadiusM,
    /** Grid cells the agent may not enter although they are open (locked doors, SCR-201). */
    shut: ReadonlySet<number> = new Set(),
  ) {
    const { grid, clearance, reach } = model;
    this.finder = new PathFinder(grid);
    this.passableCell = (x, y) => {
      const i = grid.index(x, y);
      return i >= 0 && !shut.has(i) && !grid.isBlockedIndex(i) && (reach[i] ?? 0) >= radius;
    };
    this.roomyCell = (x, y) => {
      const i = grid.index(x, y);
      return i >= 0 && !shut.has(i) && !grid.isBlockedIndex(i) && (clearance[i] ?? 0) >= radius;
    };
  }

  /** True when the agent can stand at the plan point. */
  canStand(p: Vec2): boolean {
    const c = this.model.grid.cellOf(p);
    return this.passableCell(c.x, c.y);
  }

  /** Nearest standable point within `maxM` (cell center), or undefined. */
  nearestStandable(p: Vec2, maxM: number = PATH_CONFIG.targetAdjustRadiusM): Vec2 | undefined {
    if (this.canStand(p)) return p;
    const grid = this.model.grid;
    const c = nearestPassable(
      grid,
      this.passableCell,
      grid.cellOf(p),
      Math.ceil(maxM / grid.cellM),
    );
    return c ? grid.center(c.x, c.y) : undefined;
  }

  /**
   * Path from `from` to `to`. Errors: `PATH_TARGET_UNREACHABLE` (no standable cell near the
   * target), `PATH_START_BLOCKED`, `PATH_NONE`, `PATH_NODE_LIMIT`.
   */
  find(from: Vec2, to: Vec2): Result<NavPath> {
    const target = this.nearestStandable(to);
    if (!target) return err(domainError("PATH_TARGET_UNREACHABLE", "Can't go there."));
    const start = this.nearestStandable(from, 0.5);
    if (!start) return err(domainError("PATH_START_BLOCKED", "The start is blocked."));
    // Prefer cells whose center fits the whole circle; gaps where the agent fits only off-center
    // use cells it fits somewhere in (D-035), and collision funnels it through.
    const roomy = this.search(this.roomyCell, start, target);
    const found = roomy.ok ? roomy : this.search(this.passableCell, start, target);
    if (!found.ok) return found;
    const raw = [from, ...found.value.points, target];
    const waypoints = dedupe(this.smooth(raw, found.value.cellOk));
    return ok({ waypoints, target, lengthM: pathLength(waypoints) });
  }

  private search(
    cellOk: (x: number, y: number) => boolean,
    start: Vec2,
    target: Vec2,
  ): Result<{ points: Vec2[]; cellOk: (x: number, y: number) => boolean }> {
    const grid = this.model.grid;
    const near = (p: Vec2): Cell | undefined =>
      nearestPassable(grid, cellOk, grid.cellOf(p), Math.ceil(0.6 / grid.cellM));
    const s = near(start);
    const t = near(target);
    if (!s || !t) return err(domainError("PATH_NONE", "No path exists between the two cells."));
    const found = this.finder.find(cellOk, s, t, { maxNodes: PATH_CONFIG.astarMaxNodes });
    if (!found.ok) return found;
    return ok({ points: found.value.cells.map((c) => grid.center(c.x, c.y)), cellOk });
  }

  /**
   * String pulling: keep a waypoint only when the next one is not in line of sight. Shortcuts
   * must keep the agent's full radius clear; in gaps narrower than that, the cell path stays.
   */
  smooth(
    points: readonly Vec2[],
    cellOk: (x: number, y: number) => boolean = this.roomyCell,
  ): Vec2[] {
    if (points.length <= 2) return [...points];
    const out: Vec2[] = [points[0] ?? [0, 0]];
    let anchor = 0;
    for (let i = 2; i < points.length; i += 1) {
      if (!this.lineOfSight(points[anchor] ?? [0, 0], points[i] ?? [0, 0], cellOk)) {
        anchor = i - 1;
        out.push(points[anchor] ?? [0, 0]);
      }
    }
    out.push(points[points.length - 1] ?? [0, 0]);
    return out;
  }

  /** True when every cell the segment passes through (supercover) is standable. */
  lineOfSight(
    a: Vec2,
    b: Vec2,
    cellOk: (x: number, y: number) => boolean = this.passableCell,
  ): boolean {
    const grid = this.model.grid;
    const ca = grid.cellOf(a);
    const cb = grid.cellOf(b);
    let x = ca.x;
    let y = ca.y;
    const dx = Math.abs(cb.x - x);
    const dy = Math.abs(cb.y - y);
    const sx = cb.x > x ? 1 : -1;
    const sy = cb.y > y ? 1 : -1;
    let ix = 0;
    let iy = 0;
    if (!cellOk(x, y)) return false;
    while (ix < dx || iy < dy) {
      const decision = (1 + 2 * ix) * dy - (1 + 2 * iy) * dx;
      if (decision === 0) {
        // Exactly through a corner: both side cells must be free (no corner cutting).
        if (!cellOk(x + sx, y) || !cellOk(x, y + sy)) return false;
        x += sx;
        y += sy;
        ix += 1;
        iy += 1;
      } else if (decision < 0) {
        x += sx;
        ix += 1;
      } else {
        y += sy;
        iy += 1;
      }
      if (!cellOk(x, y)) return false;
    }
    return true;
  }
}

function dedupe(points: readonly Vec2[]): Vec2[] {
  return points.filter((p, i) => {
    const prev = points[i - 1];
    return !prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 1e-6;
  });
}

/** Total length of a polyline. */
export function pathLength(points: readonly Vec2[]): number {
  let sum = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1] ?? [0, 0];
    const b = points[i] ?? [0, 0];
    sum += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return sum;
}
