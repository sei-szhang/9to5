import { cross, distance, dot, sub, type Vec2 } from "./vec2";

/** Shortest distance from point `p` to the segment `a`–`b`. */
export function distanceToSegment(p: Vec2, a: Vec2, b: Vec2): number {
  return distance(p, closestPointOnSegment(p, a, b));
}

/** Point on segment `a`–`b` closest to `p`. */
export function closestPointOnSegment(p: Vec2, a: Vec2, b: Vec2): Vec2 {
  const ab = sub(b, a);
  const lengthSq = dot(ab, ab);
  if (lengthSq === 0) return a;
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / lengthSq));
  return [a[0] + ab[0] * t, a[1] + ab[1] * t];
}

/** Orientation of the turn a→b→c: 1 left (positive cross), −1 right, 0 collinear. */
export function orientation(a: Vec2, b: Vec2, c: Vec2, epsilon = 1e-12): -1 | 0 | 1 {
  const value = cross(sub(b, a), sub(c, a));
  if (Math.abs(value) <= epsilon) return 0;
  return value > 0 ? 1 : -1;
}

/** True when `q` lies on segment `p`–`r`, given that the three points are collinear. */
function onSegment(p: Vec2, q: Vec2, r: Vec2): boolean {
  return (
    q[0] <= Math.max(p[0], r[0]) &&
    q[0] >= Math.min(p[0], r[0]) &&
    q[1] <= Math.max(p[1], r[1]) &&
    q[1] >= Math.min(p[1], r[1])
  );
}

/** True when segments `p1`–`q1` and `p2`–`q2` share at least one point. */
export function segmentsIntersect(p1: Vec2, q1: Vec2, p2: Vec2, q2: Vec2): boolean {
  const o1 = orientation(p1, q1, p2);
  const o2 = orientation(p1, q1, q2);
  const o3 = orientation(p2, q2, p1);
  const o4 = orientation(p2, q2, q1);
  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && onSegment(p1, p2, q1)) return true;
  if (o2 === 0 && onSegment(p1, q2, q1)) return true;
  if (o3 === 0 && onSegment(p2, p1, q2)) return true;
  return o4 === 0 && onSegment(p2, q1, q2);
}
