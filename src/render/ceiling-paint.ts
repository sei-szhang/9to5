/** Flat plan shapes and small solids, collected as colored triangles for a floor's ceiling. */
import type * as THREE from "three";
import type { PlanMesh } from "../world";
import type { Vec2 } from "../core";

/** One plan triangle of a room's floor. */
export type Triangle = readonly [Vec2, Vec2, Vec2];

/** The plan box around a room. */
export interface Bounds {
  readonly min: Vec2;
  readonly max: Vec2;
}

/** The triangles of a floor mesh. */
export function trianglesOf(m: PlanMesh): Triangle[] {
  const at = (i: number): Vec2 => [m.positions[i * 2] ?? 0, m.positions[i * 2 + 1] ?? 0];
  const out: Triangle[] = [];
  for (let t = 0; t + 2 < m.indices.length; t += 3)
    out.push([at(m.indices[t] ?? 0), at(m.indices[t + 1] ?? 0), at(m.indices[t + 2] ?? 0)]);
  return out;
}

/** The box around some triangles. */
export function boundsOf(tris: readonly Triangle[]): Bounds {
  const xs = tris.flatMap((t) => t.map((p) => p[0]));
  const zs = tris.flatMap((t) => t.map((p) => p[1]));
  return { min: [Math.min(...xs), Math.min(...zs)], max: [Math.max(...xs), Math.max(...zs)] };
}

const side = (a: Vec2, b: Vec2, p: Vec2): number =>
  (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

/** The part of a convex shape inside a triangle (Sutherland-Hodgman). */
function clip(shape: readonly Vec2[], tri: Triangle): Vec2[] {
  const turn = Math.sign(side(tri[0], tri[1], tri[2]));
  let poly: readonly Vec2[] = shape;
  const [p0, p1, p2] = tri;
  for (const [a, b] of [
    [p0, p1],
    [p1, p2],
    [p2, p0],
  ] as const) {
    const next: Vec2[] = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length] ?? p;
      const [dp, dq] = [side(a, b, p) * turn, side(a, b, q) * turn];
      if (dp >= 0) next.push(p);
      if (dp >= 0 !== dq >= 0) {
        const t = dp / (dp - dq);
        next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    });
    poly = next;
  }
  return [...poly];
}

/** The corners of a plan rectangle. */
export const rect = (x0: number, z0: number, x1: number, z1: number): Vec2[] => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
];

/** True when the whole disc of radius `r` at `p` lies in the room. */
export function clear(p: Vec2, r: number, tris: readonly Triangle[]): boolean {
  const inside = (q: Vec2): boolean =>
    tris.some((t) => {
      const s = [side(t[0], t[1], q), side(t[1], t[2], q), side(t[2], t[0], q)];
      return s.every((v) => v >= -1e-9) || s.every((v) => v <= 1e-9);
    });
  return [0, 1, 2, 3, 4, 5, 6, 7].every((i) =>
    inside([p[0] + r * Math.cos((i * Math.PI) / 4), p[1] + r * Math.sin((i * Math.PI) / 4)]),
  );
}

/** Evenly spaced offsets that center a grid of about `step` over `from`..`to`. */
export function spread(from: number, to: number, step: number): number[] {
  const n = Math.max(1, Math.round((to - from) / step));
  return Array.from({ length: n }, (_, i) => from + ((i + 0.5) * (to - from)) / n);
}

/** Collects colored triangles. */
export class Paint {
  readonly positions: number[] = [];
  readonly colors: number[] = [];

  /** A flat convex shape at height `y`. */
  flat(poly: readonly Vec2[], y: number, color: THREE.Color): void {
    for (let i = 1; i + 1 < poly.length; i += 1)
      for (const p of [poly[0], poly[i], poly[i + 1]] as Vec2[]) {
        this.positions.push(p[0], y, p[1]);
        this.colors.push(color.r, color.g, color.b);
      }
  }

  /** Flat convex shapes, cut to the room. */
  within(
    shapes: readonly (readonly Vec2[])[],
    tris: readonly Triangle[],
    y: number,
    color: THREE.Color,
  ): void {
    for (const shape of shapes)
      for (const tri of tris) {
        const part = clip(shape, tri);
        if (part.length > 2) this.flat(part, y, color);
      }
  }

  /** A solid shape, its sides darker than its underside so it reads without light. */
  solid(shape: THREE.BufferGeometry, at: THREE.Vector3, color: THREE.Color, turn = 0): void {
    const g = shape.index ? shape.toNonIndexed() : shape;
    g.rotateY(turn);
    g.translate(at.x, at.y, at.z);
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    for (let i = 0; i < p.count; i += 1) {
      const k = n.getY(i) < -0.5 ? 1 : 0.78 + 0.1 * Math.abs(n.getX(i));
      this.positions.push(p.getX(i), p.getY(i), p.getZ(i));
      this.colors.push(color.r * k, color.g * k, color.b * k);
    }
    if (g !== shape) g.dispose();
    shape.dispose();
  }
}
