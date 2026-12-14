import { rotate, type Vec2 } from "./vec2";

/** Similarity transform from image pixels to plan meters (doc 03 §1). */
export interface SimilarityTransform {
  readonly metersPerPixel: number;
  readonly rotationRad: number;
  readonly translateM: Vec2;
}

/** The identity transform (1 m per pixel, no rotation, no offset). */
export const IDENTITY_TRANSFORM: SimilarityTransform = {
  metersPerPixel: 1,
  rotationRad: 0,
  translateM: [0, 0],
};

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

/** Transform that applies `first`, then `second`. */
export function composeTransforms(
  first: SimilarityTransform,
  second: SimilarityTransform,
): SimilarityTransform {
  const translated = pixelToPlan(second, first.translateM);
  return {
    metersPerPixel: first.metersPerPixel * second.metersPerPixel,
    rotationRad: first.rotationRad + second.rotationRad,
    translateM: translated,
  };
}

/**
 * Similarity that maps `a1 → b1` and `a2 → b2` exactly (two-point alignment, FR-EDT-06).
 * Returns undefined when `a1` and `a2` coincide.
 */
export function similarityFromPairs(
  a1: Vec2,
  a2: Vec2,
  b1: Vec2,
  b2: Vec2,
): SimilarityTransform | undefined {
  const da: Vec2 = [a2[0] - a1[0], a2[1] - a1[1]];
  const db: Vec2 = [b2[0] - b1[0], b2[1] - b1[1]];
  const lengthA = Math.hypot(da[0], da[1]);
  if (lengthA === 0) return undefined;
  const scaleFactor = Math.hypot(db[0], db[1]) / lengthA;
  const rotationRad = Math.atan2(db[1], db[0]) - Math.atan2(da[1], da[0]);
  const r = rotate(a1, rotationRad);
  return {
    metersPerPixel: scaleFactor,
    rotationRad,
    translateM: [b1[0] - r[0] * scaleFactor, b1[1] - r[1] * scaleFactor],
  };
}
