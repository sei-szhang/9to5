import type { Rect, Vec2 } from "./vec2";
import { segmentsIntersect } from "./segment";

/**
 * Signed area by the shoelace formula. Positive means counter-clockwise in a y-up frame.
 * Doc 03 calls room polygons "counter-clockwise" in this sense (D-019): its example room has
 * positive signed area even though image space is y-down.
 */
export function signedArea(polygon: readonly Vec2[]): number {
  let sum = 0;
  for (let i = 0; i < polygon.length; i += 1) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    if (a && b) sum += a[0] * b[1] - b[0] * a[1];
  }
  return sum / 2;
}

/** Absolute area. */
export function polygonArea(polygon: readonly Vec2[]): number {
  return Math.abs(signedArea(polygon));
}

/** True when the signed area is positive (see {@link signedArea}). */
export function isCounterClockwise(polygon: readonly Vec2[]): boolean {
  return signedArea(polygon) > 0;
}

/** Same polygon with vertex order reversed. */
export function reversePolygon(polygon: readonly Vec2[]): Vec2[] {
  return [...polygon].reverse();
}

/** True when no two non-adjacent edges touch and there are at least 3 vertices. */
export function isSimplePolygon(polygon: readonly Vec2[]): boolean {
  const n = polygon.length;
  if (n < 3) return false;
  for (let i = 0; i < n; i += 1) {
    const a1 = polygon[i];
    const a2 = polygon[(i + 1) % n];
    if (!a1 || !a2) return false;
    for (let j = i + 1; j < n; j += 1) {
      const adjacent = j === i + 1 || (i === 0 && j === n - 1);
      if (adjacent) continue;
      const b1 = polygon[j];
      const b2 = polygon[(j + 1) % n];
      if (b1 && b2 && segmentsIntersect(a1, a2, b1, b2)) return false;
    }
  }
  return true;
}

/** Even-odd point-in-polygon test. Points exactly on an edge may go either way. */
export function polygonContains(polygon: readonly Vec2[], p: Vec2): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i];
    const b = polygon[j];
    if (!a || !b) continue;
    const crosses = a[1] > p[1] !== b[1] > p[1];
    if (crosses && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) {
      inside = !inside;
    }
  }
  return inside;
}

/** Area centroid; falls back to the vertex average for degenerate polygons. */
export function polygonCentroid(polygon: readonly Vec2[]): Vec2 {
  const area = signedArea(polygon);
  if (Math.abs(area) < 1e-12) {
    const sum = polygon.reduce<[number, number]>((s, p) => [s[0] + p[0], s[1] + p[1]], [0, 0]);
    return polygon.length === 0 ? [0, 0] : [sum[0] / polygon.length, sum[1] / polygon.length];
  }
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < polygon.length; i += 1) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    if (!a || !b) continue;
    const f = a[0] * b[1] - b[0] * a[1];
    cx += (a[0] + b[0]) * f;
    cy += (a[1] + b[1]) * f;
  }
  return [cx / (6 * area), cy / (6 * area)];
}

/** Bounding rectangle of a non-empty point list. */
export function boundingRect(points: readonly Vec2[]): Rect {
  if (points.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of points) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}
