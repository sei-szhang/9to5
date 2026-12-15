import type { Mask } from "../types";

const INF = 1e20;

function edt1d(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array): void {
  let k = 0;
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;
  for (let q = 1; q < n; q += 1) {
    let s = 0;
    for (;;) {
      const vk = v[k] ?? 0;
      s = ((f[q] ?? 0) + q * q - ((f[vk] ?? 0) + vk * vk)) / (2 * q - 2 * vk);
      if (s <= (z[k] ?? 0) && k > 0) k -= 1;
      else break;
    }
    if (s <= (z[k] ?? 0)) {
      v[k] = q;
      z[k] = -INF;
      z[k + 1] = INF;
      continue;
    }
    k += 1;
    v[k] = q;
    z[k] = s;
    z[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < n; q += 1) {
    while ((z[k + 1] ?? INF) < q) k += 1;
    const vk = v[k] ?? 0;
    d[q] = (q - vk) * (q - vk) + (f[vk] ?? 0);
  }
}

/**
 * Exact Euclidean distance from each set pixel to the nearest unset pixel (Felzenszwalb and
 * Huttenlocher). Unset pixels get 0. Pixels beyond the image border count as unset.
 */
export function distanceTransform(m: Mask): Float32Array {
  const w = m.width + 2;
  const h = m.height + 2;
  const grid = new Float64Array(w * h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const inside = x > 0 && y > 0 && x <= m.width && y <= m.height;
      grid[y * w + x] = inside && m.data[(y - 1) * m.width + (x - 1)] ? INF : 0;
    }
  }
  const n = Math.max(w, h);
  const f = new Float64Array(n);
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  for (let x = 0; x < w; x += 1) {
    for (let y = 0; y < h; y += 1) f[y] = grid[y * w + x] ?? 0;
    edt1d(f, h, d, v, z);
    for (let y = 0; y < h; y += 1) grid[y * w + x] = d[y] ?? 0;
  }
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) f[x] = grid[y * w + x] ?? 0;
    edt1d(f, w, d, v, z);
    for (let x = 0; x < w; x += 1) grid[y * w + x] = d[x] ?? 0;
  }
  const out = new Float32Array(m.width * m.height);
  for (let y = 0; y < m.height; y += 1) {
    for (let x = 0; x < m.width; x += 1) {
      out[y * m.width + x] = Math.sqrt(grid[(y + 1) * w + (x + 1)] ?? 0);
    }
  }
  return out;
}
