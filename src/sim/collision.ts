import type { Vec2 } from "../core";
import { CellFlag } from "../core";
import type { FloorModel } from "../world";
import { blockerOverlap, type DoorBlocker } from "./doors";

/** Cell flags the circle's center may never be in. */
const CENTER_BLOCKED = CellFlag.OUTSIDE | CellFlag.OBSTACLE;

/**
 * How deep (meters) a circle reaches into walls or obstacles (exact geometry,
 * SCR-016). A center outside the building counts as fully blocked. 0 means free.
 */
export function circleOverlap(
  model: FloorModel,
  p: Vec2,
  radius: number,
  blockers: readonly DoorBlocker[] = [],
): number {
  if ((model.grid.flagsAt(p) & CENTER_BLOCKED) !== 0) return radius * 2;
  const walls = radius - model.collision.distance(p, radius + 0.5);
  return Math.max(0, walls, blockerOverlap(blockers, p, radius));
}

/**
 * When a move along one axis hits a corner (a door jamb), shifts sideways by the smallest probe
 * that frees that axis, so the circle funnels through openings it fits (D-036).
 */
function sidestep(
  model: FloorModel,
  p: Vec2,
  blocked: Vec2,
  radius: number,
  options: {
    readonly stepM: number;
    readonly tolerance: number;
    readonly blockers?: readonly DoorBlocker[];
  },
  fits: (q: Vec2, current: number) => boolean,
): Vec2 {
  const len = Math.hypot(blocked[0], blocked[1]);
  if (len < 1e-9) return p;
  const side: Vec2 = [-blocked[1] / len, blocked[0] / len];
  const shift = Math.min(len, options.stepM) * 0.6;
  for (let k = 1; k <= 4; k += 1) {
    for (const s of [1, -1]) {
      const q: Vec2 = [p[0] + side[0] * shift * k * s, p[1] + side[1] * shift * k * s];
      const ahead: Vec2 = [q[0] + blocked[0], q[1] + blocked[1]];
      const current = circleOverlap(model, p, radius, options.blockers);
      if (fits(ahead, current) && fits(q, current)) {
        // Take one shift now; the next sub-steps continue through the gap.
        return [p[0] + side[0] * shift * s, p[1] + side[1] * shift * s];
      }
    }
  }
  return p;
}

/** How far to each side the wall's direction is sampled, and the push off it while sliding. */
const PROBE_M = 0.01;
const LIFT_M = 0.002;

/**
 * Where a step ends once what goes into the nearest wall is taken out of it, for walls at a slant,
 * which stop both axes (curved walls, SCR-1992). Undefined when nothing is left.
 */
function alongWall(model: FloorModel, p: Vec2, step: Vec2, radius: number): Vec2 | undefined {
  const at = (x: number, z: number): number => model.collision.distance([x, z], radius + 0.5);
  const gx = at(p[0] + PROBE_M, p[1]) - at(p[0] - PROBE_M, p[1]);
  const gz = at(p[0], p[1] + PROBE_M) - at(p[0], p[1] - PROBE_M);
  const len = Math.hypot(gx, gz);
  if (len < 1e-9) return undefined;
  const n: Vec2 = [gx / len, gz / len];
  const into = Math.min(0, step[0] * n[0] + step[1] * n[1]);
  const x = step[0] - into * n[0];
  const z = step[1] - into * n[1];
  // Head on into a wall there is nothing to slide along.
  if (into === 0 || Math.hypot(x, z) < 0.05 * Math.hypot(step[0], step[1])) return undefined;
  return [p[0] + x + n[0] * LIFT_M, p[1] + z + n[1] * LIFT_M];
}

/** Result of a collision move: where the circle ended and which axes were stopped. */
export interface MoveResult {
  readonly position: Vec2;
  readonly blockedX: boolean;
  readonly blockedZ: boolean;
}

/**
 * Moves a circle by `delta` against the grid, X then Z per sub-step, so it slides along walls
 * (doc 08 §4). A move is accepted when it does not deepen the current overlap, which keeps the
 * invariant "overlap ≤ tolerance" once it holds. Around outside corners, where both axes stop
 * but the diagonal is free, the circle is nudged along the diagonal by up to `nudge`.
 */
export function moveCircle(
  model: FloorModel,
  from: Vec2,
  delta: Vec2,
  radius: number,
  options: {
    readonly stepM: number;
    readonly tolerance: number;
    readonly nudge: number;
    /** Closed doors (SCR-031). */
    readonly blockers?: readonly DoorBlocker[];
  },
): MoveResult {
  const dist = Math.hypot(delta[0], delta[1]);
  const steps = Math.max(1, Math.ceil(dist / options.stepM));
  const sx = delta[0] / steps;
  const sz = delta[1] / steps;
  let p: Vec2 = from;
  let blockedX = false;
  let blockedZ = false;
  const fits = (q: Vec2, current: number): boolean => {
    const o = circleOverlap(model, q, radius, options.blockers);
    return o <= options.tolerance || o <= current;
  };
  for (let i = 0; i < steps; i += 1) {
    const current = circleOverlap(model, p, radius, options.blockers);
    const tryX: Vec2 = [p[0] + sx, p[1]];
    const xOk = sx === 0 || fits(tryX, current);
    if (xOk) p = tryX;
    else blockedX = true;
    const tryZ: Vec2 = [p[0], p[1] + sz];
    const zOk = sz === 0 || fits(tryZ, circleOverlap(model, p, radius, options.blockers));
    if (zOk) p = tryZ;
    else blockedZ = true;
    if (!xOk && !zOk) {
      const len = Math.hypot(sx, sz);
      const k = Math.min(options.nudge, len) / (len || 1);
      const diag: Vec2 = [p[0] + sx * k, p[1] + sz * k];
      if (fits(diag, current)) {
        p = diag;
        continue;
      }
      const next = alongWall(model, p, [sx, sz], radius);
      if (next && fits(next, current)) p = next;
      else break;
    } else if (!xOk || !zOk) {
      p = sidestep(model, p, xOk ? [0, sz] : [sx, 0], radius, options, fits);
    }
  }
  return { position: p, blockedX, blockedZ };
}
