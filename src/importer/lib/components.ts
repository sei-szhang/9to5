import type { Rect } from "../../core";
import type { Mask } from "../types";

/** A connected component of set pixels. */
export interface Component {
  readonly label: number;
  readonly area: number;
  readonly bbox: Rect;
  /** Pixel indices (row-major) in scan order. */
  readonly pixels: Int32Array;
}

/** Result of connected-component labeling. */
export interface Labeling {
  readonly labels: Int32Array;
  readonly components: Component[];
}

/**
 * Labels connected components of set pixels (8- or 4-connected), in scan order, so labels are
 * deterministic. Label 0 is background; component k has label k + 1.
 */
export function labelComponents(m: Mask, connectivity: 4 | 8 = 8): Labeling {
  const labels = new Int32Array(m.width * m.height);
  const components: Component[] = [];
  const stack = new Int32Array(m.width * m.height);
  const offsets = connectivity === 8 ? NEIGHBORS_8 : NEIGHBORS_4;
  for (let start = 0; start < m.data.length; start += 1) {
    if (!m.data[start] || labels[start]) continue;
    components.push(flood(m, start, components.length + 1, labels, stack, offsets));
  }
  return { labels, components };
}

/** Flood-fills one component from `start`, writing `label` into `labels`. */
function flood(
  m: Mask,
  start: number,
  label: number,
  labels: Int32Array,
  stack: Int32Array,
  offsets: readonly (readonly [number, number])[],
): Component {
  const { width: w, height: h, data } = m;
  const pixels: number[] = [];
  const box = { minX: w, minY: h, maxX: -1, maxY: -1 };
  let top = 0;
  stack[top++] = start;
  labels[start] = label;
  while (top > 0) {
    const p = stack[--top] ?? 0;
    pixels.push(p);
    const x = p % w;
    const y = (p - x) / w;
    grow(box, x, y);
    for (const [dx, dy] of offsets) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const q = ny * w + nx;
      if (data[q] && !labels[q]) {
        labels[q] = label;
        stack[top++] = q;
      }
    }
  }
  pixels.sort((a, b) => a - b);
  return {
    label,
    area: pixels.length,
    bbox: {
      x: box.minX,
      y: box.minY,
      width: box.maxX - box.minX + 1,
      height: box.maxY - box.minY + 1,
    },
    pixels: Int32Array.from(pixels),
  };
}

function grow(
  box: { minX: number; minY: number; maxX: number; maxY: number },
  x: number,
  y: number,
): void {
  box.minX = Math.min(box.minX, x);
  box.maxX = Math.max(box.maxX, x);
  box.minY = Math.min(box.minY, y);
  box.maxY = Math.max(box.maxY, y);
}

const NEIGHBORS_4: readonly (readonly [number, number])[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const NEIGHBORS_8: readonly (readonly [number, number])[] = [
  ...NEIGHBORS_4,
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

/** Mask of one component, cropped to its bbox (padded by `pad`). */
export function componentMask(
  c: Component,
  imageWidth: number,
  pad = 0,
): Mask & { x0: number; y0: number } {
  const x0 = c.bbox.x - pad;
  const y0 = c.bbox.y - pad;
  const width = c.bbox.width + 2 * pad;
  const height = c.bbox.height + 2 * pad;
  const data = new Uint8Array(width * height);
  for (const p of c.pixels) {
    const x = p % imageWidth;
    const y = (p - x) / imageWidth;
    data[(y - y0) * width + (x - x0)] = 1;
  }
  return { width, height, data, x0, y0 };
}

/** Fills holes: background regions not 4-connected to the border become set. */
export function fillHoles<T extends Mask>(m: T): T {
  const { width: w, height: h, data } = m;
  const outside = new Uint8Array(w * h);
  const stack: number[] = [];
  const push = (x: number, y: number): void => {
    const i = y * w + x;
    if (!data[i] && !outside[i]) {
      outside[i] = 1;
      stack.push(i);
    }
  };
  for (let x = 0; x < w; x += 1) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y += 1) {
    push(0, y);
    push(w - 1, y);
  }
  while (stack.length > 0) {
    const i = stack.pop() ?? 0;
    const x = i % w;
    const y = (i - x) / w;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }
  const out = new Uint8Array(w * h);
  for (let i = 0; i < out.length; i += 1) out[i] = outside[i] ? 0 : 1;
  return { ...m, data: out };
}
