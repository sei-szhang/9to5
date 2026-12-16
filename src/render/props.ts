import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { PropKind, Vec3 } from "../world";
import { PROP_COLORS } from "./palette";

/** Part of a prop: a box or cylinder in prop space (front = +z, base at y = 0). */
interface Part {
  readonly shape: "box" | "cyl";
  readonly size: Vec3;
  readonly at: Vec3;
  readonly color: string;
}

const box = (size: Vec3, at: Vec3, color: string): Part => ({ shape: "box", size, at, color });
const cyl = (size: Vec3, at: Vec3, color: string): Part => ({ shape: "cyl", size, at, color });

/** Low-poly prop recipes (doc 07 §3). Sizes in meters. */
const RECIPES: Record<PropKind, readonly Part[]> = {
  desk: [
    box([1.4, 0.04, 0.7], [0, 0.72, -0.1], PROP_COLORS.desk),
    box([0.05, 0.72, 0.6], [-0.65, 0, -0.1], PROP_COLORS.desk),
    box([0.4, 0.6, 0.6], [0.48, 0, -0.1], "#8f6f4f"),
    box([0.6, 0.38, 0.03], [0, 0.78, -0.35], "#2b2f36"),
    box([0.5, 0.06, 0.5], [0, 0.45, 0.45], "#4a5563"),
    box([0.5, 0.5, 0.06], [0, 0.48, 0.7], "#4a5563"),
    cyl([0.05, 0.45, 0.05], [0, 0, 0.45], "#2b2f36"),
  ],
  computer: [
    box([1.6, 0.05, 0.8], [0, 0.72, -0.1], "#2f6f8f"),
    box([1.6, 0.72, 0.05], [0, 0, -0.48], "#245a75"),
    box([0.06, 0.72, 0.75], [-0.77, 0, -0.1], "#245a75"),
    box([0.06, 0.72, 0.75], [0.77, 0, -0.1], "#245a75"),
    box([0.9, 0.5, 0.04], [0, 0.82, -0.38], "#111418"),
    box([0.84, 0.44, 0.02], [0, 0.85, -0.355], "#4fc3f7"),
    box([0.2, 0.45, 0.45], [0.6, 0.77, -0.2], "#1f2328"),
    box([0.55, 0.08, 0.55], [0, 0.45, 0.45], "#e07a00"),
    box([0.55, 0.6, 0.08], [0, 0.5, 0.72], "#e07a00"),
    cyl([0.05, 0.45, 0.05], [0, 0, 0.45], "#2b2f36"),
  ],
  printer: [
    box([0.6, 0.9, 0.5], [0, 0, 0], PROP_COLORS.printer),
    box([0.5, 0.06, 0.4], [0, 0.9, 0], "#f4f5f6"),
  ],
  water: [
    cyl([0.18, 1.0, 0.18], [0, 0, 0], "#dfe4e8"),
    cyl([0.14, 0.38, 0.14], [0, 1.0, 0], PROP_COLORS.water),
  ],
  counter: [
    box([1.8, 0.92, 0.6], [0, 0, 0], PROP_COLORS.counter),
    box([0.7, 1.9, 0.65], [1.3, 0, 0], "#e9ecef"),
  ],
  fridge: [box([0.7, 1.9, 0.65], [0, 0, 0], PROP_COLORS.fridge)],
  "restroom-sign": [
    box([0.3, 0.3, 0.03], [0, 1.6, 0], PROP_COLORS["restroom-sign"]),
    box([0.08, 0.18, 0.04], [0, 1.65, 0], "#ffffff"),
  ],
  mail: [
    box([1.2, 1.4, 0.4], [0, 0, 0], PROP_COLORS.mail),
    box([1.1, 0.03, 0.42], [0, 0.45, 0], "#6b5d4b"),
    box([1.1, 0.03, 0.42], [0, 0.9, 0], "#6b5d4b"),
  ],
  recycling: [
    box([0.35, 0.7, 0.35], [-0.4, 0, 0], "#2f80ed"),
    box([0.35, 0.7, 0.35], [0, 0, 0], PROP_COLORS.recycling),
    box([0.35, 0.7, 0.35], [0.4, 0, 0], "#7a7f87"),
  ],
  sofa: [
    box([1.8, 0.45, 0.8], [0, 0, 0], PROP_COLORS.sofa),
    box([1.8, 0.45, 0.2], [0, 0.4, -0.3], PROP_COLORS.sofa),
  ],
  "elevator-doors": [
    box([1.2, 2.2, 0.06], [0, 0, 0], PROP_COLORS["elevator-doors"]),
    box([0.02, 2.1, 0.08], [0, 0.05, 0], "#6f757d"),
    box([0.1, 0.2, 0.05], [0.8, 1.1, 0], "#2f80ed"),
  ],
  "stairs-arrow": [
    box([0.15, 0.01, 0.7], [0, 0.01, 0], PROP_COLORS["stairs-arrow"]),
    box([0.5, 0.01, 0.15], [0, 0.01, 0.3], PROP_COLORS["stairs-arrow"]),
  ],
  "exit-sign": [box([0.4, 0.15, 0.05], [0, 2.2, 0], PROP_COLORS["exit-sign"])],
  vending: [
    box([0.9, 1.9, 0.8], [0, 0, 0], PROP_COLORS.vending),
    box([0.6, 1.2, 0.02], [-0.1, 0.5, 0.41], "#fff3c4"),
  ],
  cafe: [
    box([1.5, 1.0, 0.6], [0, 0, 0], PROP_COLORS.cafe),
    box([0.4, 0.4, 0.4], [0.4, 1.0, 0], "#3a3f47"),
  ],
  marker: [
    cyl([0.2, 0.04, 0.2], [0, 0, 0], "#3a3f47"),
    cyl([0.03, 1.2, 0.03], [0, 0.04, 0], "#6f757d"),
    box([0.36, 0.36, 0.04], [0, 1.1, 0.03], PROP_COLORS.marker),
    box([0.2, 0.06, 0.05], [0, 1.25, 0.03], "#ffffff"),
  ],
};

/** Builds a merged, vertex-colored geometry for a prop kind (one draw call per kind). */
export function propGeometry(kind: PropKind): THREE.BufferGeometry {
  const parts = RECIPES[kind].map((p) => {
    const g =
      p.shape === "box"
        ? new THREE.BoxGeometry(p.size[0], p.size[1], p.size[2])
        : new THREE.CylinderGeometry(p.size[0], p.size[0], p.size[1], 10);
    g.translate(p.at[0], p.at[1] + p.size[1] / 2, p.at[2]);
    const color = new THREE.Color(p.color);
    const count = g.getAttribute("position").count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) colors.set([color.r, color.g, color.b], i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return g.index ? g.toNonIndexed() : g;
  });
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  return merged;
}
