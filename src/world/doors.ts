import { polygonContains, type FloorSpec, type Vec2 } from "../core";
import { directionToPlan, toPlan } from "./plan";

/** True when the door opens into a restricted room (it stays closed, doc 07 §2). */
export function doorIntoRestricted(
  floor: FloorSpec,
  door: FloorSpec["doors"][number],
  restrictedPolygons: readonly (readonly Vec2[])[],
): boolean {
  const center = toPlan(floor, door.center);
  const dir = directionToPlan(floor, door.wallAngleRad);
  const n: Vec2 = [-dir[1], dir[0]];
  return [1, -1].some((s) => {
    const probe: Vec2 = [center[0] + n[0] * s * 0.5, center[1] + n[1] * s * 0.5];
    return restrictedPolygons.some((poly) => polygonContains(poly, probe));
  });
}
