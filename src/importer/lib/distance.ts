import type { Mask } from "../types";

const INF = 1e20;

/** Intersection of the parabolas rooted at q and vk (Felzenszwalb–Huttenlocher). */
function parabolaCross(f: Float64Array, q: number, vk: number): number {
  return ((f[q] ?? 0) + q * q - ((f[vk] ?? 0) + vk * vk)) / (2 * q - 2 * vk);
}

/** Builds the lower envelope of the parabolas into `v` (roots) and `z` (boundaries). */
function lowerEnvelope(f: Float64Array, n: number, v: Int32Array, z: Float64Array): void {
  let k = 0;
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;
  for (let q = 1; q < n; q += 1) {
    let s = parabolaCross(f, q, v[k] ?? 0);
    while (s <= (z[k] ?? 0) && k > 0) {
      k -= 1;
      s = parabolaCross(f, q, v[k] ?? 0);
    }
    if (s <= (z[k] ?? 0)) {
      v[k] = q;
      z[k] = -INF;
    } else {
      k += 1;
      v[k] = q;
      z[k] = s;
    }
    z[k + 1] = INF;
  }
}

function edt1d(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array): void {
  lowerEnvelope(f, n, v, z);
  let k = 0;
  for (let q = 0; q < n; q += 1) {
    while ((z[k + 1] ?? INF) < q) k += 1;
    const vk = v[k] ?? 0;
    d[q] = (q - vk) * (q - vk) + (f[vk] ?? 0);
  }
}

/** Squared-distance seed grid with a one-pixel unset border. */
function seedGrid(m: Mask, w: number, h: number): Float64Array {
  const grid = new Float64Array(w * h);
  for (let y = 1; y <= m.height; y += 1) {
    for (let x = 1; x <= m.width; x += 1) {
      if (m.data[(y - 1) * m.width + (x - 1)]) grid[y * w + x] = INF;
    }
  }
  return grid;
}

/** One separable pass: along columns (`stride` = w) or rows (`stride` = 1). */
function pass(
  grid: Float64Array,
  lines: number,
  len: number,
  lineStep: number,
  stride: number,
): void {
  const f = new Float64Array(len);
  const d = new Float64Array(len);
  const v = new Int32Array(len);
  const z = new Float64Array(len + 1);
  for (let l = 0; l < lines; l += 1) {
    const base = l * lineStep;
    for (let i = 0; i < len; i += 1) f[i] = grid[base + i * stride] ?? 0;
    edt1d(f, len, d, v, z);
    for (let i = 0; i < len; i += 1) grid[base + i * stride] = d[i] ?? 0;
  }
}

/**
 * Exact Euclidean distance from each set pixel to the nearest unset pixel (Felzenszwalb and
 * Huttenlocher). Unset pixels get 0. Pixels beyond the image border count as unset.
 */
export function distanceTransform(m: Mask): Float32Array {
  const w = m.width + 2;
  const h = m.height + 2;
  const grid = seedGrid(m, w, h);
  pass(grid, w, h, 1, w);
  pass(grid, h, w, w, 1);
  const out = new Float32Array(m.width * m.height);
  for (let y = 0; y < m.height; y += 1) {
    for (let x = 0; x < m.width; x += 1) {
      out[y * m.width + x] = Math.sqrt(grid[(y + 1) * w + (x + 1)] ?? 0);
    }
  }
  return out;
}
