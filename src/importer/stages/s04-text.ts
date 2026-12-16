import type { ImporterConfig, Rect } from "../../core";
import { labelComponents, type Component } from "../lib/components";
import { createMask, fillPolygon, maskWhere } from "../lib/mask";
import {
  ColorClass,
  type Mask,
  type OcrCrop,
  type OverlayRegion,
  type RasterRGBA,
  type StageContext,
  type TextRegion,
} from "../types";
import type { ClassMap } from "./s01-classify";
import { strokeWidth } from "./s03-overlays";

/** Output of S4. */
export interface TextOutput {
  readonly regions: TextRegion[];
  /** Crops for OCR, one per non-pictogram region, keyed by region id. */
  readonly crops: OcrCrop[];
  /** Union of text bboxes padded by 1 px; removed from ink in S5. */
  readonly mask: Mask;
}

const MAX_TEXT_STROKE_PX = 3;
const BBOX_PAD_PX = 2;
const CROP_PAD_PX = 8;
const TEXT_MASK_PAD_PX = 1;
const STRAIGHT_STROKE_MIN_ELONGATION = 25;
/** Lightness of tinted ink strokes inside overlays (anti-aliased, lighter than plain ink). */
const TINTED_TEXT_MAX_L = 50;
const TINTED_TEXT_MARGIN_L = 10;
/** Lightness of white caption strokes inside overlays. */
const OVERLAY_TEXT_MIN_L = 80;

/** S4 — text regions, OCR crops and the text mask (doc 05 S4). */
export function detectText(
  raster: RasterRGBA,
  classes: ClassMap,
  badgeMask: Mask,
  overlays: readonly OverlayRegion[],
  config: ImporterConfig,
  ctx: StageContext,
): TextOutput {
  const inOverlay = createMask(classes.width, classes.height);
  overlays.forEach((o, k) => {
    fillPolygon(inOverlay, o.polygon, k + 1);
  });
  const darkMax = overlays.map((_, k) => tintedTextMaxL(classes, inOverlay, k + 1));
  const L = classes.lightness;
  // Ink under an overlay is tinted and its anti-aliased strokes are lighter than plain ink.
  const dark = (v: number, i: number): boolean => {
    const k = inOverlay.data[i] ?? 0;
    return v === ColorClass.INK || (k > 0 && (L[i] ?? 100) <= (darkMax[k - 1] ?? 0));
  };
  const light = (_: number, i: number): boolean =>
    (inOverlay.data[i] ?? 0) > 0 && (L[i] ?? 0) >= OVERLAY_TEXT_MIN_L;
  const base = groupLines(characters(classes, badgeMask, dark, config), "base");
  const overlayLines = groupLines(characters(classes, badgeMask, light, config), "overlay");
  markPictograms(overlayLines);
  const regions: TextRegion[] = [...base, ...overlayLines]
    .sort((a, b) => a.bbox.y - b.bbox.y || a.bbox.x - b.bbox.x)
    .map((r, i) => ({ ...r, id: `text-${String(i + 1).padStart(3, "0")}` }));
  const crops = regions
    .filter((r) => !r.pictogram)
    .map((r) => ocrCrop(raster, r, config.ocrUpscale));
  const mask = createMask(classes.width, classes.height);
  for (const r of regions) fillRect(mask, r.bbox, TEXT_MASK_PAD_PX);
  ctx.debugLayer("text", mask);
  return { regions, crops, mask };
}

/** Tinted-ink threshold for one overlay: clearly darker than its fill, never above 50. */
function tintedTextMaxL(classes: ClassMap, inOverlay: Mask, value: number): number {
  const hist = new Uint32Array(101);
  let n = 0;
  for (let i = 0; i < inOverlay.data.length; i += 1) {
    if (inOverlay.data[i] !== value) continue;
    const l = classes.lightness[i] ?? 0;
    hist[l] = (hist[l] ?? 0) + 1;
    n += 1;
  }
  let acc = 0;
  let median = 0;
  for (; median < 100; median += 1) {
    acc += hist[median] ?? 0;
    if (acc * 2 >= n) break;
  }
  return Math.min(TINTED_TEXT_MAX_L, median - TINTED_TEXT_MARGIN_L);
}

/** Character candidates: components of one class with text-like size and stroke (S4 step 1). */
function characters(
  classes: ClassMap,
  badgeMask: Mask,
  pixel: (v: number, i: number) => boolean,
  config: ImporterConfig,
): Component[] {
  const m = maskWhere(
    classes.width,
    classes.height,
    classes.data,
    (v, i) => !badgeMask.data[i] && pixel(v, i),
  );
  return labelComponents(m).components.filter((c) => {
    const { width, height } = c.bbox;
    if (Math.max(width, height) > 3 * config.textMaxHeightPx) return false;
    if (height < config.textMinHeightPx || height > config.textMaxHeightPx) return false;
    if (width > 2 * config.textMaxHeightPx) return false;
    if (isDiagonalStroke(c, classes.width)) return false;
    if (isHollowRect(c, classes.width)) return false;
    return strokeWidth(c, classes.width) <= MAX_TEXT_STROKE_PX;
  });
}

/**
 * A hollow square or rectangle (a column symbol): four straight sides and an empty center. Letters
 * such as O, 0 or D have rounded corners (D-062).
 */
function isHollowRect(c: Component, imageWidth: number): boolean {
  const { x, y, width, height } = c.bbox;
  if (width < 6 || height < 6) return false;
  const set = new Set(c.pixels);
  const has = (px: number, py: number): boolean => set.has(py * imageWidth + px);
  // Each side of the box is a straight ink run (≥ 80 %, inspecting the outer two pixels).
  const share = (n: number, hit: (k: number) => boolean): number => {
    let k = 0;
    for (let i = 0; i < n; i += 1) if (hit(i)) k += 1;
    return k / n;
  };
  const x1 = x + width - 1;
  const y1 = y + height - 1;
  const sides = [
    share(width, (i) => has(x + i, y) || has(x + i, y + 1)),
    share(width, (i) => has(x + i, y1) || has(x + i, y1 - 1)),
    share(height, (i) => has(x, y + i) || has(x + 1, y + i)),
    share(height, (i) => has(x1, y + i) || has(x1 - 1, y + i)),
  ];
  const cx = x + Math.floor(width / 2);
  const cy = y + Math.floor(height / 2);
  return sides.every((v) => v >= 0.8) && !has(cx, cy);
}

/**
 * A lone straight diagonal stroke is a door leaf whose wall end is hidden (under a restricted
 * outline or a badge), not a character.
 */
function isDiagonalStroke(c: Component, imageWidth: number): boolean {
  let sx = 0;
  let sy = 0;
  for (const p of c.pixels) {
    sx += p % imageWidth;
    sy += Math.floor(p / imageWidth);
  }
  const mx = sx / c.area;
  const my = sy / c.area;
  let xx = 0;
  let yy = 0;
  let xy = 0;
  for (const p of c.pixels) {
    const dx = (p % imageWidth) - mx;
    const dy = Math.floor(p / imageWidth) - my;
    xx += dx * dx;
    yy += dy * dy;
    xy += dx * dy;
  }
  const tr = xx + yy;
  const det = xx * yy - xy * xy;
  const disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
  const major = tr / 2 + disc;
  const minor = Math.max(1e-9, tr / 2 - disc);
  if (major / minor < STRAIGHT_STROKE_MIN_ELONGATION) return false;
  const angle = Math.abs((Math.atan2(2 * xy, xx - yy) / 2) * (180 / Math.PI));
  return angle >= 25 && angle <= 65;
}

type Line = Omit<TextRegion, "id"> & { pictogram: boolean; chars: number };

/** Groups characters into lines: same baseline band and small horizontal gaps (S4 step 2). */
function groupLines(chars: readonly Component[], style: "base" | "overlay"): Line[] {
  const sorted = [...chars].sort((a, b) => a.bbox.x - b.bbox.x || a.bbox.y - b.bbox.y);
  const parent = sorted.map((_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i] ?? i] ?? i;
    return i;
  };
  for (let i = 0; i < sorted.length; i += 1) {
    for (let j = i + 1; j < sorted.length; j += 1) {
      const a = sorted[i];
      const b = sorted[j];
      if (!a || !b) continue;
      const h = Math.max(a.bbox.height, b.bbox.height);
      if (b.bbox.x - (a.bbox.x + a.bbox.width) > 1.6 * h) continue;
      const dy = Math.abs(a.bbox.y + a.bbox.height / 2 - (b.bbox.y + b.bbox.height / 2));
      if (dy < 0.4 * h) parent[find(j)] = find(i);
    }
  }
  const groups = new Map<number, Component[]>();
  sorted.forEach((c, i) => {
    const root = find(i);
    groups.set(root, [...(groups.get(root) ?? []), c]);
  });
  return [...groups.values()].map((g) => ({
    bbox: padRect(unionRect(g.map((c) => c.bbox)), BBOX_PAD_PX),
    style,
    pictogram: false,
    chars: g.length,
  }));
}

/** A roughly square white cluster sitting just above an overlay text line is a pictogram. */
function markPictograms(lines: Line[]): void {
  for (const l of lines) {
    const aspect = l.bbox.width / l.bbox.height;
    if (aspect < 0.7 || aspect > 1.4) continue;
    const below = lines.some(
      (o) =>
        o !== l &&
        o.bbox.y >= l.bbox.y + l.bbox.height * 0.5 &&
        o.bbox.y - (l.bbox.y + l.bbox.height) <= 1.5 * l.bbox.height &&
        o.bbox.x < l.bbox.x + l.bbox.width &&
        l.bbox.x < o.bbox.x + o.bbox.width,
    );
    if (below) l.pictogram = true;
  }
}

function unionRect(rects: readonly Rect[]): Rect {
  const x0 = Math.min(...rects.map((r) => r.x));
  const y0 = Math.min(...rects.map((r) => r.y));
  const x1 = Math.max(...rects.map((r) => r.x + r.width));
  const y1 = Math.max(...rects.map((r) => r.y + r.height));
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

function padRect(r: Rect, pad: number): Rect {
  return { x: r.x - pad, y: r.y - pad, width: r.width + 2 * pad, height: r.height + 2 * pad };
}

function fillRect(m: Mask, r: Rect, pad: number): void {
  const x0 = Math.max(0, Math.floor(r.x - pad));
  const y0 = Math.max(0, Math.floor(r.y - pad));
  const x1 = Math.min(m.width, Math.ceil(r.x + r.width + pad));
  const y1 = Math.min(m.height, Math.ceil(r.y + r.height + pad));
  for (let y = y0; y < y1; y += 1) m.data.fill(1, y * m.width + x0, y * m.width + x1);
}

/** Grayscale crop, inverted for overlay text, upscaled (bicubic), Otsu-binarized, padded (S4). */
export function ocrCrop(raster: RasterRGBA, region: TextRegion, upscale: number): OcrCrop {
  const x0 = Math.max(0, Math.floor(region.bbox.x));
  const y0 = Math.max(0, Math.floor(region.bbox.y));
  const w = Math.max(1, Math.min(raster.width, Math.ceil(region.bbox.x + region.bbox.width)) - x0);
  const h = Math.max(
    1,
    Math.min(raster.height, Math.ceil(region.bbox.y + region.bbox.height)) - y0,
  );
  const gray = new Float32Array(w * h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = ((y + y0) * raster.width + x + x0) * 4;
      const v =
        0.299 * (raster.data[i] ?? 0) +
        0.587 * (raster.data[i + 1] ?? 0) +
        0.114 * (raster.data[i + 2] ?? 0);
      gray[y * w + x] = region.style === "overlay" ? 255 - v : v;
    }
  }
  const up = bicubicScale(gray, w, h, upscale);
  const sw = w * upscale;
  const sh = h * upscale;
  const t = otsuThreshold(up);
  const width = sw + 2 * CROP_PAD_PX;
  const height = sh + 2 * CROP_PAD_PX;
  const out = new Uint8Array(width * height).fill(255);
  for (let y = 0; y < sh; y += 1) {
    for (let x = 0; x < sw; x += 1) {
      out[(y + CROP_PAD_PX) * width + x + CROP_PAD_PX] = (up[y * sw + x] ?? 255) <= t ? 0 : 255;
    }
  }
  return { id: region.id, width, height, gray: out };
}

function cubic(p0: number, p1: number, p2: number, p3: number, t: number): number {
  return (
    p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)))
  );
}

/** Catmull-Rom bicubic resampling by an integer factor. */
export function bicubicScale(src: Float32Array, w: number, h: number, k: number): Float32Array {
  const sw = w * k;
  const sh = h * k;
  const out = new Float32Array(sw * sh);
  const at = (x: number, y: number): number =>
    src[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))] ?? 0;
  for (let y = 0; y < sh; y += 1) {
    const fy = (y + 0.5) / k - 0.5;
    const iy = Math.floor(fy);
    const ty = fy - iy;
    for (let x = 0; x < sw; x += 1) {
      const fx = (x + 0.5) / k - 0.5;
      const ix = Math.floor(fx);
      const tx = fx - ix;
      const rows = [-1, 0, 1, 2].map((d) =>
        cubic(at(ix - 1, iy + d), at(ix, iy + d), at(ix + 1, iy + d), at(ix + 2, iy + d), tx),
      );
      out[y * sw + x] = cubic(rows[0] ?? 0, rows[1] ?? 0, rows[2] ?? 0, rows[3] ?? 0, ty);
    }
  }
  return out;
}

/** Otsu's threshold over 0..255 values. */
export function otsuThreshold(values: Float32Array): number {
  const hist = new Float64Array(256);
  for (const v of values) {
    const k = Math.max(0, Math.min(255, Math.round(v)));
    hist[k] = (hist[k] ?? 0) + 1;
  }
  const total = values.length;
  let sum = 0;
  for (let i = 0; i < 256; i += 1) sum += i * (hist[i] ?? 0);
  let sumB = 0;
  let wB = 0;
  let best = 0;
  let threshold = 127;
  for (let t = 0; t < 256; t += 1) {
    wB += hist[t] ?? 0;
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;
    sumB += t * (hist[t] ?? 0);
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) ** 2;
    if (between > best) {
      best = between;
      threshold = t;
    }
  }
  return threshold;
}
