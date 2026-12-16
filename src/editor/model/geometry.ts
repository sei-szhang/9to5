import {
  closestPointOnSegment,
  distance,
  distanceToSegment,
  signedArea,
  type Vec2,
} from "../../core";
import {
  createMask,
  fillPolygon,
  simplifyRing,
  traceOuterContour,
  type Mask,
} from "../../importer";

/** Mutable copy of a point, as the schema types want it. */
export function pt(v: Vec2): [number, number] {
  return [v[0], v[1]];
}

/** Where a segment crosses a polygon edge. */
interface Crossing {
  readonly edge: number;
  readonly point: Vec2;
}

function crossing(p: Vec2, q: Vec2, a: Vec2, b: Vec2): Vec2 | undefined {
  const r: Vec2 = [q[0] - p[0], q[1] - p[1]];
  const s: Vec2 = [b[0] - a[0], b[1] - a[1]];
  const den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-12) return undefined;
  const t = ((a[0] - p[0]) * s[1] - (a[1] - p[1]) * s[0]) / den;
  const u = ((a[0] - p[0]) * r[1] - (a[1] - p[1]) * r[0]) / den;
  if (t < 0 || t > 1 || u < 0 || u >= 1) return undefined;
  return [p[0] + t * r[0], p[1] + t * r[1]];
}

/**
 * Splits a simple polygon along the segment p→q (Room split tool, doc 06 step 5). The segment must
 * cross the boundary exactly twice. Both halves keep the input's orientation. Undefined otherwise.
 */
export function splitPolygon(
  polygon: readonly Vec2[],
  p: Vec2,
  q: Vec2,
): [Vec2[], Vec2[]] | undefined {
  const hits: Crossing[] = [];
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length] ?? a;
    const point = crossing(p, q, a, b);
    if (point) hits.push({ edge: i, point });
  });
  if (hits.length !== 2) return undefined;
  const [h1, h2] = hits as [Crossing, Crossing];
  const n = polygon.length;
  const first: Vec2[] = [h1.point];
  for (let i = h1.edge + 1; i <= h2.edge; i += 1) first.push(polygon[i % n] ?? p);
  first.push(h2.point);
  const second: Vec2[] = [h2.point];
  for (let i = h2.edge + 1; i <= h1.edge + n; i += 1) second.push(polygon[i % n] ?? p);
  second.push(h1.point);
  const clean = (ring: Vec2[]): Vec2[] => dedupe(ring);
  const a = clean(first);
  const b = clean(second);
  if (a.length < 3 || b.length < 3) return undefined;
  if (Math.abs(signedArea(a)) < 1 || Math.abs(signedArea(b)) < 1) return undefined;
  return [a, b];
}

function dedupe(ring: readonly Vec2[]): Vec2[] {
  return ring.filter((v, i) => distance(v, ring[(i + 1) % ring.length] ?? v) > 1e-6);
}

/**
 * Union of two rooms separated by at most `gapPx` (the wall between them), as one simple polygon
 * with positive area (Room merge tool). Rasterized at 1 px, closed by the gap, traced and
 * simplified. Undefined when the rooms are farther apart than the gap.
 */
export function mergePolygons(
  a: readonly Vec2[],
  b: readonly Vec2[],
  gapPx: number,
): Vec2[] | undefined {
  const all = [...a, ...b];
  const pad = Math.ceil(gapPx) + 2;
  const x0 = Math.floor(Math.min(...all.map((v) => v[0]))) - pad;
  const y0 = Math.floor(Math.min(...all.map((v) => v[1]))) - pad;
  const x1 = Math.ceil(Math.max(...all.map((v) => v[0]))) + pad;
  const y1 = Math.ceil(Math.max(...all.map((v) => v[1]))) + pad;
  const m = createMask(x1 - x0, y1 - y0);
  const shift = (poly: readonly Vec2[]): Vec2[] => poly.map((v) => [v[0] - x0, v[1] - y0]);
  fillPolygon(m, shift(a));
  fillPolygon(m, shift(b));
  const r = Math.ceil(gapPx / 2) + 1;
  const closed = boxFilter(boxFilter(m, r, true), r, false);
  const seed = m.data.indexOf(1);
  if (seed < 0) return undefined;
  const ring = traceOuterContour(componentOf(closed, seed));
  if (ring.length < 3) return undefined;
  const outerArea = Math.abs(signedArea(ring));
  const parts = Math.abs(signedArea(a)) + Math.abs(signedArea(b));
  // Two separate blobs: the tracer found only one of them.
  if (outerArea < parts * 0.98) return undefined;
  return simplifyRing(ring, 1).map((v) => [v[0] + x0, v[1] + y0]);
}

/**
 * Square dilation (`grow`) or erosion by radius r, separable; pixels outside the mask count as
 * unset. Dilating then eroding closes gaps up to 2r wide.
 */
function boxFilter(m: Mask, r: number, grow: boolean): Mask {
  const pass = (src: Uint8Array, horizontal: boolean): Uint8Array => {
    const out = new Uint8Array(src.length);
    const { width: w, height: h } = m;
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        let any = false;
        let all = true;
        for (let k = -r; k <= r; k += 1) {
          const xx = horizontal ? x + k : x;
          const yy = horizontal ? y : y + k;
          const v = xx >= 0 && yy >= 0 && xx < w && yy < h ? src[yy * w + xx] === 1 : false;
          any ||= v;
          all &&= v;
        }
        out[y * w + x] = (grow ? any : all) ? 1 : 0;
      }
    }
    return out;
  };
  return { width: m.width, height: m.height, data: pass(pass(m.data, true), false) };
}

/** Mask of the 4-connected component containing pixel `seed`. */
function componentOf(m: Mask, seed: number): Mask {
  const out = createMask(m.width, m.height);
  const stack = [seed];
  out.data[seed] = 1;
  while (stack.length > 0) {
    const i = stack.pop() ?? 0;
    const x = i % m.width;
    const next = [x > 0 ? i - 1 : -1, x < m.width - 1 ? i + 1 : -1, i - m.width, i + m.width];
    for (const j of next) {
      if (j >= 0 && j < m.data.length && m.data[j] === 1 && out.data[j] === 0) {
        out.data[j] = 1;
        stack.push(j);
      }
    }
  }
  return out;
}

/** Nearest segment (by index) within `maxPx` of `p`, with the closest point on it. */
export function nearestSegment<T extends { readonly a: Vec2; readonly b: Vec2 }>(
  segments: readonly T[],
  p: Vec2,
  maxPx: number,
): { readonly segment: T; readonly point: Vec2 } | undefined {
  let best: { segment: T; point: Vec2; d: number } | undefined;
  for (const s of segments) {
    const d = distanceToSegment(p, s.a, s.b);
    if (d <= maxPx && (!best || d < best.d)) {
      best = { segment: s, point: closestPointOnSegment(p, s.a, s.b), d };
    }
  }
  return best && { segment: best.segment, point: best.point };
}

/** Snaps `p` to the nearest point in `candidates` within `maxPx` (wall endpoint snapping, 8 px). */
export function snapPoint(p: Vec2, candidates: readonly Vec2[], maxPx: number): Vec2 {
  let best: Vec2 = p;
  let bestD = maxPx;
  for (const c of candidates) {
    const d = distance(p, c);
    if (d <= bestD) {
      best = c;
      bestD = d;
    }
  }
  return best;
}

/** Constrains b so that a→b is at 0/45/90° (Shift in the wall tool). */
export function constrainAngle(a: Vec2, b: Vec2): Vec2 {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const step = Math.PI / 4;
  const angle = Math.round(Math.atan2(dy, dx) / step) * step;
  const len = Math.hypot(dx, dy);
  return [a[0] + Math.cos(angle) * len, a[1] + Math.sin(angle) * len];
}
