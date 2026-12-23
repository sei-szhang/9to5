import type { Vec2 } from "../core";
import type { BoxInstance } from "./geometry";

/** Radius in meters of the floor icon at stairs and elevators. */
export const CONNECTOR_LABEL_RADIUS_M = 0.75;

/** True when a disc of radius `r` at `p` reaches under or over one of the (unturned) boxes. */
function covered(p: Vec2, r: number, boxes: readonly BoxInstance[]): boolean {
  return boxes.some((b) => {
    const dx = Math.max(Math.abs(p[0] - b.position[0]) - b.size[0] / 2, 0);
    const dz = Math.max(Math.abs(p[1] - b.position[2]) - b.size[2] / 2, 0);
    return Math.hypot(dx, dz) < r - 0.01;
  });
}

/**
 * Where a connector's floor icon goes: on its badge, unless stair steps would bury it, then as
 * far toward the arrival point as it takes to lie clear on the floor in front of them. This is
 * the point the player sees, so walking and clicking use it too.
 */
export function labelSpot(
  zone: { readonly position: Vec2; readonly arrival: Vec2 },
  steps: readonly BoxInstance[],
): Vec2 {
  const [x, z] = zone.position;
  const dx = zone.arrival[0] - x;
  const dz = zone.arrival[1] - z;
  const len = Math.hypot(dx, dz);
  if (len < 1e-6) return zone.position;
  for (let d = 0; d <= 2.5; d += 0.05) {
    const p: Vec2 = [x + (dx / len) * d, z + (dz / len) * d];
    if (!covered(p, CONNECTOR_LABEL_RADIUS_M, steps)) return p;
  }
  return zone.position;
}
