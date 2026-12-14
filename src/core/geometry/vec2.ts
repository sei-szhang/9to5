/** A 2D point or vector. Stored as a tuple so it matches the JSON form `[x, y]`. */
export type Vec2 = readonly [number, number];

/** Axis-aligned rectangle (doc 03 `RectPx`). */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Sum of two vectors. */
export function add(a: Vec2, b: Vec2): Vec2 {
  return [a[0] + b[0], a[1] + b[1]];
}

/** Difference `a − b`. */
export function sub(a: Vec2, b: Vec2): Vec2 {
  return [a[0] - b[0], a[1] - b[1]];
}

/** Vector scaled by `k`. */
export function scale(a: Vec2, k: number): Vec2 {
  return [a[0] * k, a[1] * k];
}

/** Dot product. */
export function dot(a: Vec2, b: Vec2): number {
  return a[0] * b[0] + a[1] * b[1];
}

/** 2D cross product (z of the 3D cross product). */
export function cross(a: Vec2, b: Vec2): number {
  return a[0] * b[1] - a[1] * b[0];
}

/** Euclidean length. */
export function length(a: Vec2): number {
  return Math.hypot(a[0], a[1]);
}

/** Distance between two points. */
export function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/** Linear interpolation from `a` (t = 0) to `b` (t = 1). */
export function lerp(a: Vec2, b: Vec2, t: number): Vec2 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/** Unit vector in the direction of `a`; the zero vector stays zero. */
export function normalize(a: Vec2): Vec2 {
  const len = length(a);
  return len === 0 ? [0, 0] : [a[0] / len, a[1] / len];
}

/** Vector rotated by `angleRad` (positive = from +x toward +y). */
export function rotate(a: Vec2, angleRad: number): Vec2 {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return [a[0] * c - a[1] * s, a[0] * s + a[1] * c];
}

/** True when both coordinates differ by at most `epsilon`. */
export function nearlyEqual(a: Vec2, b: Vec2, epsilon = 1e-9): boolean {
  return Math.abs(a[0] - b[0]) <= epsilon && Math.abs(a[1] - b[1]) <= epsilon;
}

/** True when the point lies inside the rectangle (edges included). */
export function rectContains(rect: Rect, p: Vec2): boolean {
  return (
    p[0] >= rect.x && p[0] <= rect.x + rect.width && p[1] >= rect.y && p[1] <= rect.y + rect.height
  );
}
