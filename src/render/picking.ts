import type { Vec2 } from "../core";

/** What a screen point hits (issue #20). */
export interface PickResult {
  /** Where a click walks to: the floor point, or the near side of a wall in front of it. */
  readonly floorPoint: Vec2 | undefined;
  /** Plan point to look objects up at; undefined when a wall hides what is behind it. */
  readonly objectPoint: Vec2 | undefined;
  /** What the ray met first. */
  readonly surface: "floor" | "wall" | "object" | "none";
}

/** A ray hit on scene geometry, nearest first, in plan coordinates. */
export interface SceneHit {
  readonly kind: "wall" | "object";
  /** Distance along the ray. */
  readonly distance: number;
  /** Plan point (x, z) of the hit. */
  readonly at: Vec2;
  /** Plan point that names the object (a prop's center); defaults to `at`. */
  readonly anchor?: Vec2;
}

/** How far a wall hit is moved toward the camera so the walk target is on the near side. */
export const WALL_STEP_BACK_M = 0.35;

/**
 * Picks the nearest of the scene hits and the floor-plane hit (doc 07 §8, issue #20). A wall
 * in front hides everything behind it: no object, and the walk target is stepped back toward
 * the camera.
 */
export function resolvePick(
  hits: readonly SceneHit[],
  floor: { readonly at: Vec2; readonly distance: number } | undefined,
  cameraPlan: Vec2,
): PickResult {
  const first = hits[0];
  if (!first || (floor && floor.distance <= first.distance)) {
    return floor
      ? { floorPoint: floor.at, objectPoint: floor.at, surface: "floor" }
      : { floorPoint: undefined, objectPoint: undefined, surface: "none" };
  }
  if (first.kind === "object") {
    const anchor = first.anchor ?? first.at;
    return { floorPoint: first.at, objectPoint: anchor, surface: "object" };
  }
  const dx = cameraPlan[0] - first.at[0];
  const dz = cameraPlan[1] - first.at[1];
  const len = Math.hypot(dx, dz);
  const step = len > 1e-6 ? WALL_STEP_BACK_M / len : 0;
  return {
    floorPoint: [first.at[0] + dx * step, first.at[1] + dz * step],
    objectPoint: undefined,
    surface: "wall",
  };
}

/** Height of a wall after the cutaway shader scales it (`cut` 0..1, `ratio` = cut height / height). */
export function cutWallHeight(height: number, cut: number, ratio: number): number {
  return height * (1 + (ratio - 1) * cut);
}

/** The point of `points` nearest to `at` within `maxM`, if any (a door part names its door). */
export function nearestWithin(at: Vec2, points: readonly Vec2[], maxM: number): Vec2 | undefined {
  let best: Vec2 | undefined;
  let bestD = maxM;
  for (const p of points) {
    const d = Math.hypot(p[0] - at[0], p[1] - at[1]);
    if (d <= bestD) [best, bestD] = [p, d];
  }
  return best;
}
