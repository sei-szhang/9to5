import { skin } from "./styles/current";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const KNOB_M = 0.045;
const LEVER_M = 0.14;
const PLATE_M = { radius: 0.05, depth: 0.012 } as const;

/**
 * The knobs of one door leaf, on both faces, as one low-poly shape around the leaf's middle
 * plane: every leaf of a floor draws it in a single instanced call (SCR-1690).
 */
export function knobGeometry(leafThicknessM: number): THREE.BufferGeometry {
  const { lever } = skin().knob;
  const parts = [-1, 1].flatMap((side) => {
    const face = leafThicknessM / 2;
    const plate = new THREE.CylinderGeometry(PLATE_M.radius, PLATE_M.radius, PLATE_M.depth, 10)
      .rotateX(Math.PI / 2)
      .translate(0, 0, side * (face + PLATE_M.depth / 2));
    // A knob, or a lever handle on a short neck.
    const knob = lever
      ? new THREE.BoxGeometry(LEVER_M, 0.028, 0.022).translate(
          -LEVER_M / 2 + 0.015,
          0,
          side * (face + KNOB_M),
        )
      : new THREE.SphereGeometry(KNOB_M, 10, 8).translate(0, 0, side * (face + KNOB_M));
    if (lever) {
      const neck = new THREE.CylinderGeometry(0.014, 0.014, KNOB_M, 8)
        .rotateX(Math.PI / 2)
        .translate(0, 0, side * (face + KNOB_M / 2));
      return [plate, neck, knob];
    }
    return [plate, knob];
  });
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return merged;
}
