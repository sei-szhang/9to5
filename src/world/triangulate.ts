import { cross, signedArea, sub, type Vec2 } from "../core";

/**
 * Ear-clipping triangulation of a simple polygon. Returns vertex index triples, wound like the
 * input. Room outlines are small (tens of vertices), so O(n³) worst case is fine.
 */
export function triangulate(polygon: readonly Vec2[]): number[] {
  const n = polygon.length;
  if (n < 3) return [];
  const sign = signedArea(polygon) >= 0 ? 1 : -1;
  const remaining = polygon.map((_, i) => i);
  const out: number[] = [];
  let guard = n * n;
  while (remaining.length > 3 && guard > 0) {
    guard -= 1;
    const ear = findEar(polygon, remaining, sign);
    if (ear < 0) break; // degenerate input: fan the rest
    const m = remaining.length;
    out.push(remaining[(ear + m - 1) % m] ?? 0, remaining[ear] ?? 0, remaining[(ear + 1) % m] ?? 0);
    remaining.splice(ear, 1);
  }
  for (let i = 1; i + 1 < remaining.length; i += 1)
    out.push(remaining[0] ?? 0, remaining[i] ?? 0, remaining[i + 1] ?? 0);
  return out;
}

function findEar(polygon: readonly Vec2[], idx: readonly number[], sign: number): number {
  const m = idx.length;
  for (let k = 0; k < m; k += 1) {
    const a = polygon[idx[(k + m - 1) % m] ?? 0] ?? [0, 0];
    const b = polygon[idx[k] ?? 0] ?? [0, 0];
    const c = polygon[idx[(k + 1) % m] ?? 0] ?? [0, 0];
    if (cross(sub(b, a), sub(c, b)) * sign <= 1e-12) continue; // reflex or flat
    if (!anyInside(polygon, idx, k, [a, b, c], sign)) return k;
  }
  return -1;
}

function inTriangle(p: Vec2, a: Vec2, b: Vec2, c: Vec2, sign: number): boolean {
  const d1 = cross(sub(b, a), sub(p, a)) * sign;
  const d2 = cross(sub(c, b), sub(p, b)) * sign;
  const d3 = cross(sub(a, c), sub(p, c)) * sign;
  return d1 >= 0 && d2 >= 0 && d3 >= 0;
}

/** True when a vertex other than the ear's three corners lies inside triangle `tri`. */
function anyInside(
  polygon: readonly Vec2[],
  idx: readonly number[],
  k: number,
  tri: readonly [Vec2, Vec2, Vec2],
  sign: number,
): boolean {
  const m = idx.length;
  for (let j = 0; j < m; j += 1) {
    if (j === k || j === (k + m - 1) % m || j === (k + 1) % m) continue;
    if (inTriangle(polygon[idx[j] ?? 0] ?? [0, 0], tri[0], tri[1], tri[2], sign)) return true;
  }
  return false;
}
