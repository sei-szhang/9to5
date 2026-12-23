import { pixelToPlan, type FloorSpec, type Vec2 } from "../core";
import { PX_PER_M } from "../plan";

/** Compiled plans put plan (0, 0) this many meters inside the image (src/plan MARGIN_M). */
const MARGIN_M = 2;

/** A plan point as a pixel of its floor's compiled image. */
const px = (p: Vec2): Vec2 => [(p[0] + MARGIN_M) * PX_PER_M, (p[1] + MARGIN_M) * PX_PER_M];

/** A plan point in the built floor's meters (the office can be scaled). */
export function toGame(floor: FloorSpec, p: Vec2): Vec2 {
  return pixelToPlan(floor.transform, px(p));
}
