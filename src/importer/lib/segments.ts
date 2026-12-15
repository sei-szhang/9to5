import type { Vec2 } from "../../core";

/** A straight piece of ink with its measured stroke thickness. */
export interface Seg {
  readonly a: Vec2;
  readonly b: Vec2;
  readonly thickness: number;
}

/** Segment length. */
export function segLength(s: { a: Vec2; b: Vec2 }): number {
  return Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
}

/** Direction angle in [0, π). */
export function segAngle(s: { a: Vec2; b: Vec2 }): number {
  const t = Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]);
  return t < 0 ? t + Math.PI : t >= Math.PI ? t - Math.PI : t;
}

/** Smallest difference between two undirected angles, in [0, π/2]. */
export function angleDiff(a: number, b: number): number {
  const d = Math.abs(a - b) % Math.PI;
  return Math.min(d, Math.PI - d);
}

/** Distance from p to the infinite line through s. */
export function lineDistance(p: Vec2, s: { a: Vec2; b: Vec2 }): number {
  const dx = s.b[0] - s.a[0];
  const dy = s.b[1] - s.a[1];
  const len = Math.hypot(dx, dy);
  if (len === 0) return Math.hypot(p[0] - s.a[0], p[1] - s.a[1]);
  return Math.abs(dx * (p[1] - s.a[1]) - dy * (p[0] - s.a[0])) / len;
}

/** Parameter of p projected on s (0 at a, 1 at b). */
export function project(p: Vec2, s: { a: Vec2; b: Vec2 }): number {
  const dx = s.b[0] - s.a[0];
  const dy = s.b[1] - s.a[1];
  const len2 = dx * dx + dy * dy;
  return len2 === 0 ? 0 : ((p[0] - s.a[0]) * dx + (p[1] - s.a[1]) * dy) / len2;
}

/** Distance from p to the segment. */
export function segDistance(p: Vec2, s: { a: Vec2; b: Vec2 }): number {
  const t = Math.max(0, Math.min(1, project(p, s)));
  return Math.hypot(s.a[0] + t * (s.b[0] - s.a[0]) - p[0], s.a[1] + t * (s.b[1] - s.a[1]) - p[1]);
}

const DEG = Math.PI / 180;

/** Two segments that lie on one line (within the tolerances). */
export function collinear(s: Seg, t: Seg, maxAngleDeg: number, maxOffsetPx: number): boolean {
  if (angleDiff(segAngle(s), segAngle(t)) > maxAngleDeg * DEG) return false;
  const long = segLength(s) >= segLength(t) ? s : t;
  const short = long === s ? t : s;
  return lineDistance(short.a, long) <= maxOffsetPx && lineDistance(short.b, long) <= maxOffsetPx;
}

/** Gap between collinear segments along their common direction (negative when they overlap). */
export function collinearGap(s: Seg, t: Seg): number {
  const ts = [project(t.a, s), project(t.b, s)];
  const len = segLength(s);
  const lo = Math.min(...ts) * len;
  const hi = Math.max(...ts) * len;
  if (hi < 0) return -hi;
  if (lo > len) return lo - len;
  return -Math.min(hi, len) + Math.max(lo, 0);
}

/** Joins two collinear segments into the longest span of their endpoints, along the longer one. */
export function joinCollinear(s: Seg, t: Seg): Seg {
  const long = segLength(s) >= segLength(t) ? s : t;
  const pts = [s.a, s.b, t.a, t.b];
  const ts = pts.map((p) => project(p, long));
  const lo = Math.min(...ts);
  const hi = Math.max(...ts);
  const at = (u: number): Vec2 => [
    long.a[0] + u * (long.b[0] - long.a[0]),
    long.a[1] + u * (long.b[1] - long.a[1]),
  ];
  const ls = segLength(s);
  const lt = segLength(t);
  return { a: at(lo), b: at(hi), thickness: (s.thickness * ls + t.thickness * lt) / (ls + lt) };
}

/**
 * Repeatedly merges collinear segments whose gap is at most `maxGap` (doc 05 S5 step 7).
 * Deterministic: segments are processed in input order.
 */
export function mergeCollinear(
  segs: readonly Seg[],
  maxAngleDeg: number,
  maxOffsetPx: number,
  maxGap: number,
): Seg[] {
  const out = [...segs];
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < out.length; i += 1) {
      for (let j = i + 1; j < out.length; j += 1) {
        const s = out[i];
        const t = out[j];
        if (!s || !t) continue;
        if (!collinear(s, t, maxAngleDeg, maxOffsetPx)) continue;
        if (collinearGap(s, t) > maxGap) continue;
        if (!similarThickness(s, t)) continue;
        out[i] = joinCollinear(s, t);
        out.splice(j, 1);
        j = i;
        merged = true;
      }
    }
  }
  return out;
}

/** Exterior and interior walls meeting end to end stay separate (thickness ratio ≤ 1.6). */
function similarThickness(s: Seg, t: Seg): boolean {
  const lo = Math.min(s.thickness, t.thickness);
  const hi = Math.max(s.thickness, t.thickness);
  return lo > 0 && hi / lo <= MAX_MERGE_THICKNESS_RATIO;
}

const MAX_MERGE_THICKNESS_RATIO = 1.6;

/** Snaps segments within `maxDeg` of horizontal or vertical to exact axis alignment. */
export function snapToAxis(s: Seg, maxDeg: number): Seg {
  const angle = segAngle(s);
  if (angleDiff(angle, 0) <= maxDeg * DEG) {
    const y = (s.a[1] + s.b[1]) / 2;
    return { ...s, a: [s.a[0], y], b: [s.b[0], y] };
  }
  if (angleDiff(angle, Math.PI / 2) <= maxDeg * DEG) {
    const x = (s.a[0] + s.b[0]) / 2;
    return { ...s, a: [x, s.a[1]], b: [x, s.b[1]] };
  }
  return s;
}
