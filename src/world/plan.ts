import { pixelToPlan, type FloorSpec, type Vec2 } from "../core";

/** Converts image pixels of a floor to plan meters (doc 03 §1). */
export function toPlan(floor: FloorSpec, px: Vec2): Vec2 {
  return pixelToPlan(floor.transform, px);
}

/** Converts a pixel polygon to plan meters. */
export function polygonToPlan(floor: FloorSpec, polygon: readonly Vec2[]): Vec2[] {
  return polygon.map((p) => toPlan(floor, p));
}

/** Converts a pixel length to meters. */
export function lengthToPlan(floor: FloorSpec, px: number): number {
  return px * floor.transform.metersPerPixel;
}

/** Plan direction of an image-space angle (rotation is applied, y-down stays z-south). */
export function directionToPlan(floor: FloorSpec, angleRad: number): Vec2 {
  const a = angleRad + floor.transform.rotationRad;
  return [Math.cos(a), Math.sin(a)];
}

/** Axis-aligned plan bounds of the floor's source image. */
export function floorBounds(floor: FloorSpec): { min: Vec2; max: Vec2 } {
  const { widthPx: w, heightPx: h } = floor.source;
  const corners = (
    [
      [0, 0],
      [w, 0],
      [w, h],
      [0, h],
    ] as const
  ).map((c) => toPlan(floor, c));
  const xs = corners.map((c) => c[0]);
  const zs = corners.map((c) => c[1]);
  return { min: [Math.min(...xs), Math.min(...zs)], max: [Math.max(...xs), Math.max(...zs)] };
}
