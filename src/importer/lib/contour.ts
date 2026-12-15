import { signedArea, type Vec2 } from "../../core";
import type { Mask } from "../types";

const DIRS: readonly (readonly [number, number])[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

function setAt(m: Mask, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < m.width && y < m.height && m.data[y * m.width + x] === 1;
}

/** True when the edge from vertex (x, y) along direction `d` has set on its right, unset on its left. */
function isBoundaryEdge(m: Mask, x: number, y: number, d: number): boolean {
  const [dx, dy] = DIRS[d] ?? [1, 0];
  const mx = x + dx / 2;
  const my = y + dy / 2;
  const right = setAt(m, Math.floor(mx - dy / 2), Math.floor(my + dx / 2));
  const left = setAt(m, Math.floor(mx + dy / 2), Math.floor(my - dx / 2));
  return right && !left;
}

/**
 * Outer boundary of the component containing the first set pixel in scan order, on the pixel-corner
 * lattice (crack following, 8-connected). Returns vertices at direction changes only, with positive
 * shoelace area (D-019). Empty when the mask has no set pixel.
 */
export function traceOuterContour(m: Mask, start?: number): Vec2[] {
  const first = start ?? m.data.indexOf(1);
  if (first < 0) return [];
  const sx = first % m.width;
  const sy = (first - sx) / m.width;
  const pts: Vec2[] = [];
  let x = sx;
  let y = sy;
  let d = 0;
  const limit = 4 * (m.width + 1) * (m.height + 1);
  for (let steps = 0; steps < limit; steps += 1) {
    // Prefer left, then straight, then right, then back (8-connected outer boundary).
    const order = [(d + 3) % 4, d, (d + 1) % 4, (d + 2) % 4];
    const next = order.find((e) => isBoundaryEdge(m, x, y, e)) ?? d;
    if (next !== d || steps === 0) pts.push([x, y]);
    d = next;
    const [dx, dy] = DIRS[d] ?? [1, 0];
    x += dx;
    y += dy;
    if (x === sx && y === sy) break;
  }
  if (pts.length > 1 && signedArea(pts) < 0) pts.reverse();
  return pts;
}

function perpendicularDistance(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len === 0) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  return Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / len;
}

/** Ramer–Douglas–Peucker simplification of an open polyline (iterative). */
export function simplifyPolyline(points: readonly Vec2[], epsilon: number): Vec2[] {
  if (points.length <= 2) return [...points];
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length > 0) {
    const [i0, i1] = stack.pop() ?? [0, 0];
    const a = points[i0] ?? [0, 0];
    const b = points[i1] ?? [0, 0];
    let best = -1;
    let bestD = epsilon;
    for (let i = i0 + 1; i < i1; i += 1) {
      const dd = perpendicularDistance(points[i] ?? [0, 0], a, b);
      if (dd > bestD) {
        bestD = dd;
        best = i;
      }
    }
    if (best >= 0) {
      keep[best] = 1;
      stack.push([i0, best], [best, i1]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

/** RDP on a closed ring: split at the vertex farthest from the first, simplify both halves. */
export function simplifyRing(ring: readonly Vec2[], epsilon: number): Vec2[] {
  if (ring.length <= 3) return [...ring];
  const p0 = ring[0] ?? [0, 0];
  let far = 1;
  let farD = -1;
  ring.forEach((p, i) => {
    const d = Math.hypot(p[0] - p0[0], p[1] - p0[1]);
    if (d > farD) {
      farD = d;
      far = i;
    }
  });
  const a = simplifyPolyline(ring.slice(0, far + 1), epsilon);
  const b = simplifyPolyline([...ring.slice(far), p0], epsilon);
  const out = [...a.slice(0, -1), ...b.slice(0, -1)];
  return out.length >= 3 ? out : [...ring];
}
