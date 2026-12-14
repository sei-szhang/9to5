import { cellCount, type GridShape } from "./grid";

/** Large value standing in for "no blocked cell in this row/column". */
const FAR = 1e20;

/**
 * Exact Euclidean distance (in cells) from every cell to the nearest blocked cell, using the
 * separable algorithm of Felzenszwalb & Huttenlocher. Blocked cells get 0. If nothing is
 * blocked, every cell gets `Infinity`. Used for the clearance map (doc 08 §5).
 */
export function distanceTransform(
  shape: GridShape,
  isBlocked: (index: number) => boolean,
): Float32Array {
  const { width, height } = shape;
  const squared = new Float64Array(cellCount(shape));
  for (let i = 0; i < squared.length; i += 1) squared[i] = isBlocked(i) ? 0 : FAR;
  // Columns: stride = width, n = height. Rows: stride = 1, n = width.
  for (let x = 0; x < width; x += 1) transformLine(squared, x, width, height);
  for (let y = 0; y < height; y += 1) transformLine(squared, y * width, 1, width);
  const result = new Float32Array(squared.length);
  for (let i = 0; i < squared.length; i += 1) {
    const d = squared[i] ?? FAR;
    result[i] = d >= FAR / 2 ? Infinity : Math.sqrt(d);
  }
  return result;
}

/** Applies the 1D transform in place to the line starting at `offset` with the given stride. */
function transformLine(values: Float64Array, offset: number, stride: number, n: number): void {
  const line = new Float64Array(n);
  const out = new Float64Array(n);
  for (let i = 0; i < n; i += 1) line[i] = values[offset + i * stride] ?? FAR;
  transform1d(line, n, out);
  for (let i = 0; i < n; i += 1) values[offset + i * stride] = out[i] ?? FAR;
}

/** 1D squared distance transform of `f[0..n)` into `d` (lower envelope of parabolas). */
function transform1d(f: Float64Array, n: number, d: Float64Array): void {
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q += 1) {
    let s = intersection(f, q, v[k] ?? 0);
    while (s <= (z[k] ?? -Infinity)) {
      k -= 1;
      s = intersection(f, q, v[k] ?? 0);
    }
    k += 1;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q += 1) {
    while ((z[k + 1] ?? Infinity) < q) k += 1;
    const p = v[k] ?? 0;
    d[q] = (q - p) * (q - p) + (f[p] ?? FAR);
  }
}

function intersection(f: Float64Array, q: number, p: number): number {
  return ((f[q] ?? FAR) + q * q - ((f[p] ?? FAR) + p * p)) / (2 * q - 2 * p);
}
