import type { Mask } from "../types";

/** Creates an empty mask. */
export function createMask(width: number, height: number): Mask {
  return { width, height, data: new Uint8Array(width * height) };
}

/** Mask of pixels whose value satisfies `pred`. */
export function maskWhere(
  width: number,
  height: number,
  source: ArrayLike<number>,
  pred: (v: number, i: number) => boolean,
): Mask {
  const m = createMask(width, height);
  for (let i = 0; i < m.data.length; i += 1) if (pred(source[i] ?? 0, i)) m.data[i] = 1;
  return m;
}

/** Union of masks (into a new mask). */
export function unionMasks(...masks: readonly Mask[]): Mask {
  const first = masks[0];
  if (!first) throw new RangeError("unionMasks needs at least one mask");
  const out = createMask(first.width, first.height);
  for (const m of masks) for (let i = 0; i < m.data.length; i += 1) if (m.data[i]) out.data[i] = 1;
  return out;
}

/** Number of set pixels. */
export function countSet(m: Mask): number {
  let n = 0;
  for (const v of m.data) if (v) n += 1;
  return n;
}

/** Fills a disk of radius r (pixels) centered at (cx, cy). */
export function fillDisk(m: Mask, cx: number, cy: number, r: number, value = 1): void {
  const x0 = Math.max(0, Math.floor(cx - r));
  const x1 = Math.min(m.width - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(m.height - 1, Math.ceil(cy + r));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) m.data[y * m.width + x] = value;
    }
  }
}

/** Draws a thick line (capsule) from a to b. */
export function drawLine(
  m: Mask,
  a: readonly [number, number],
  b: readonly [number, number],
  thickness: number,
  value = 1,
): void {
  const r = Math.max(0.5, thickness / 2);
  const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0]) - r));
  const x1 = Math.min(m.width - 1, Math.ceil(Math.max(a[0], b[0]) + r));
  const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1]) - r));
  const y1 = Math.min(m.height - 1, Math.ceil(Math.max(a[1], b[1]) + r));
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const t =
        len2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / len2));
      const px = a[0] + t * dx - x;
      const py = a[1] + t * dy - y;
      if (px * px + py * py <= r * r) m.data[y * m.width + x] = value;
    }
  }
}
