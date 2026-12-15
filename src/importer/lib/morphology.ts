import type { Mask } from "../types";
import { distanceTransform } from "./distance";

function invert(m: Mask): Mask {
  const data = new Uint8Array(m.data.length);
  for (let i = 0; i < data.length; i += 1) data[i] = m.data[i] ? 0 : 1;
  return { width: m.width, height: m.height, data };
}

/** Dilation by a disk of radius r (exact, via the distance transform). */
export function dilate(m: Mask, r: number): Mask {
  const d = distanceTransform(invert(m));
  const data = new Uint8Array(m.data.length);
  for (let i = 0; i < data.length; i += 1) data[i] = (d[i] ?? 0) <= r ? 1 : 0;
  return { width: m.width, height: m.height, data };
}

/** Erosion by a disk of radius r. Pixels near the border are treated as surrounded by set pixels. */
export function erode(m: Mask, r: number): Mask {
  const pad = Math.ceil(r) + 1;
  const w = m.width + 2 * pad;
  const h = m.height + 2 * pad;
  const padded = new Uint8Array(w * h).fill(1);
  for (let y = 0; y < m.height; y += 1) {
    for (let x = 0; x < m.width; x += 1)
      padded[(y + pad) * w + x + pad] = m.data[y * m.width + x] ?? 0;
  }
  const d = distanceTransform({ width: w, height: h, data: padded });
  const data = new Uint8Array(m.data.length);
  for (let y = 0; y < m.height; y += 1) {
    for (let x = 0; x < m.width; x += 1)
      data[y * m.width + x] = (d[(y + pad) * w + x + pad] ?? 0) > r ? 1 : 0;
  }
  return { width: m.width, height: m.height, data };
}

/** Morphological closing (dilate, then erode) with a disk of radius r. */
export function close(m: Mask, r: number): Mask {
  return erode(dilate(m, r), r);
}
