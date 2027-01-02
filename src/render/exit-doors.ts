import type { BoxInstance, PlanDoor, WorldConfig } from "../world";
import { hingedLeaves, rotationForDirection } from "../world";

/**
 * How a door out of the building looks (SCR-2592): a dark steel leaf with a daylight window, a push
 * bar and a kick plate on both faces, and an exit mat on the floor inside it.
 */
export const EXIT_DOOR_COLORS = {
  leaf: "#34495A",
  metal: "#C9D1D8",
  daylight: "#CFE8F7",
  mat: "#1E7F4F",
} as const;

/** Meters a part stands proud of each face of the leaf. */
const PROUD_M = 0.015;

/** A box on a leaf: `w` of its length wide, from `y` up `h`, `proud` past both faces. */
function onLeaf(leaf: BoxInstance, w: number, y: number, h: number): BoxInstance {
  const [length, , thickness] = leaf.size;
  return {
    position: [leaf.position[0], y, leaf.position[2]],
    size: [length * w, h, thickness + 2 * PROUD_M],
    rotationY: leaf.rotationY,
  };
}

/** The push bar and kick plate of each leaf. */
export function exitHardware(d: PlanDoor, config: WorldConfig, open: number): BoxInstance[] {
  return hingedLeaves(d, config, open).flatMap((leaf) => [
    onLeaf(leaf, 0.75, 0.98, 0.09),
    onLeaf(leaf, 0.9, 0.04, 0.22),
  ]);
}

/** The window of each leaf, letting the daylight in. */
export function exitWindows(d: PlanDoor, config: WorldConfig, open: number): BoxInstance[] {
  return hingedLeaves(d, config, open).map((leaf) => onLeaf(leaf, 0.6, 1.25, 0.65));
}

/** The mat on the floor, on the side the leaves swing to: the inside. */
export function exitMat(d: PlanDoor): BoxInstance {
  const side = d.swingSide === 0 ? 1 : d.swingSide;
  return {
    position: [
      d.center[0] + d.normal[0] * side * 0.5,
      0.01,
      d.center[1] + d.normal[1] * side * 0.5,
    ],
    size: [d.width * 0.85, 0.02, 0.55],
    rotationY: rotationForDirection(d.dir),
  };
}
