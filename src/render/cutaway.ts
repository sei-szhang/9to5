import { closestPointOnSegment, segmentsIntersect, type Vec2 } from "../core";
import type { WallPiece } from "../world";

/** Cutaway tunables (doc 07 §6). */
export const CUTAWAY_CONFIG = {
  cutRadiusM: 7,
  cutHeightM: 0.9,
  animateS: 0.2,
} as const;

/**
 * Which walls drop to knee height (doc 07 §6): walls crossing the line from the camera to the
 * player (seen from above), and walls within `radius` whose closest point lies on the camera
 * side of the player. Returns 1 (cut) or 0 per wall.
 */
export function cutTargets(
  walls: readonly WallPiece[],
  player: Vec2,
  camera: Vec2,
  radius: number = CUTAWAY_CONFIG.cutRadiusM,
): Uint8Array {
  const out = new Uint8Array(walls.length);
  const fwd: Vec2 = [player[0] - camera[0], player[1] - camera[1]];
  walls.forEach((w, i) => {
    if (segmentsIntersect(camera, player, w.a, w.b)) {
      out[i] = 1;
      return;
    }
    const q = closestPointOnSegment(player, w.a, w.b);
    const dx = q[0] - player[0];
    const dz = q[1] - player[1];
    if (Math.hypot(dx, dz) <= radius && dx * fwd[0] + dz * fwd[1] < 0) out[i] = 1;
  });
  return out;
}

/** Moves each cut value toward its target at a rate that covers 0..1 in `animateS`. */
export function animateCuts(
  current: Float32Array,
  targets: Uint8Array,
  dt: number,
  animateS: number,
): boolean {
  const step = animateS <= 0 ? 1 : dt / animateS;
  let changed = false;
  for (let i = 0; i < current.length; i += 1) {
    const c = current[i] ?? 0;
    const t = targets[i] ?? 0;
    if (c === t) continue;
    current[i] = t > c ? Math.min(t, c + step) : Math.max(t, c - step);
    changed = true;
  }
  return changed;
}
