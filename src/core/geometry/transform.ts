import { rotate, type Vec2 } from "./vec2";

/** Similarity transform from image pixels to plan meters (doc 03 §1). */
export interface SimilarityTransform {
  readonly metersPerPixel: number;
  readonly rotationRad: number;
  readonly translateM: Vec2;
}

/** `plan = s · R(θ) · px + t`. */
export function pixelToPlan(t: SimilarityTransform, px: Vec2): Vec2 {
  const r = rotate(px, t.rotationRad);
  return [r[0] * t.metersPerPixel + t.translateM[0], r[1] * t.metersPerPixel + t.translateM[1]];
}

/** Inverse of {@link pixelToPlan}. */
export function planToPixel(t: SimilarityTransform, plan: Vec2): Vec2 {
  const shifted: Vec2 = [
    (plan[0] - t.translateM[0]) / t.metersPerPixel,
    (plan[1] - t.translateM[1]) / t.metersPerPixel,
  ];
  return rotate(shifted, -t.rotationRad);
}
