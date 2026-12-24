import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Brass. */
export const DOOR_KNOB_COLOR = "#d9b95c";
const KNOB_M = 0.045;
const PLATE_M = { radius: 0.05, depth: 0.012 } as const;

/**
 * The knobs of one door leaf, on both faces, as one low-poly shape around the leaf's middle
 * plane: every leaf of a floor draws it in a single instanced call (SCR-1690).
 */
export function knobGeometry(leafThicknessM: number): THREE.BufferGeometry {
  const parts = [-1, 1].flatMap((side) => {
    const face = leafThicknessM / 2;
    const plate = new THREE.CylinderGeometry(PLATE_M.radius, PLATE_M.radius, PLATE_M.depth, 10)
      .rotateX(Math.PI / 2)
      .translate(0, 0, side * (face + PLATE_M.depth / 2));
    const knob = new THREE.SphereGeometry(KNOB_M, 10, 8).translate(0, 0, side * (face + KNOB_M));
    return [plate, knob];
  });
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return merged;
}
