import type { IconTemplate, ImporterConfig, PoiKind, Vec2 } from "../../core";
import { componentMask, fillHoles, labelComponents, type Component } from "../lib/components";
import { distanceTransform } from "../lib/distance";
import { close } from "../lib/morphology";
import { createMask, fillDisk, maskWhere } from "../lib/mask";
import { ColorClass, type Badge, type Mask, type StageContext } from "../types";
import type { ClassMap } from "./s01-classify";

/** Output of S2. */
export interface BadgeOutput {
  readonly badges: Badge[];
  /** Filled circles of radius r + badgeRimPx around every badge. */
  readonly mask: Mask;
  /** Large GREEN components left for S3 (indices into nothing; kept for diagnostics). */
  readonly largeGreenCount: number;
}

/** Glyph bitmap side (doc 03 `IconTemplate.size`). */
export const GLYPH_SIZE = 24;
/** Lightness above which a pixel inside a disk counts as glyph white. */
const GLYPH_MIN_LIGHTNESS = 80;
const FALLBACK_RADIUS = 15;
/** Closing radius that reconnects a disk cut by glyph strokes. */
const DISK_CLOSE_PX = 2.5;

interface Circle {
  readonly center: Vec2;
  readonly radius: number;
  readonly disk: "purple" | "green";
}

/** S2 — badge detection and glyph classification (doc 05 S2). */
export function detectBadges(
  classes: ClassMap,
  templates: readonly IconTemplate[],
  config: ImporterConfig,
  ctx: StageContext,
): BadgeOutput {
  const circles: Circle[] = [];
  let largeGreenCount = 0;
  const multi: { comp: Component; disk: "purple" | "green" }[] = [];
  for (const disk of ["purple", "green"] as const) {
    const cls = disk === "purple" ? ColorClass.PURPLE : ColorClass.GREEN;
    // Glyph strokes can cut a small disk into pieces: close small breaks before labeling.
    const m = close(
      maskWhere(classes.width, classes.height, classes.data, (v) => v === cls),
      DISK_CLOSE_PX,
    );
    for (const comp of labelComponents(m).components) {
      const kind = classifyComponent(comp, classes.width, config);
      if (kind.t === "single") circles.push({ ...kind.circle, disk });
      else if (kind.t === "multi") multi.push({ comp, disk });
      else if (kind.t === "large" && disk === "green") largeGreenCount += 1;
    }
  }
  const expected = medianRadius(circles) ?? FALLBACK_RADIUS;
  for (const { comp, disk } of multi) {
    for (const c of splitTouching(comp, classes.width, expected, config)) {
      circles.push({ ...c, disk });
    }
  }
  const sampler = glyphSampler(classes);
  const badges = dropNested(circles).map((c) => {
    const { kind, score } = classifyGlyph(sampler, c, templates, config);
    if (kind === "unknown") ctx.warn("W003", "Badge with an unknown glyph.", c.center);
    return { center: c.center, radius: c.radius, disk: c.disk, kind, score };
  });
  badges.sort((a, b) => a.center[1] - b.center[1] || a.center[0] - b.center[0]);
  const mask = createMask(classes.width, classes.height);
  for (const b of badges) fillDisk(mask, b.center[0], b.center[1], b.radius + config.badgeRimPx);
  ctx.debugLayer("badges", mask);
  return { badges, mask, largeGreenCount };
}

type ComponentKind =
  | { t: "single"; circle: { center: Vec2; radius: number } }
  | { t: "multi" }
  | { t: "large" }
  | { t: "none" };

function classifyComponent(
  c: Component,
  imageWidth: number,
  config: ImporterConfig,
): ComponentKind {
  const { width: bw, height: bh } = c.bbox;
  if (Math.min(bw, bh) > config.badgeMaxDiameterPx) return { t: "large" };
  if (Math.max(bw, bh) < config.badgeMinDiameterPx) return { t: "none" };
  const filled = solidDisk(c, imageWidth);
  let area = 0;
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < filled.data.length; i += 1) {
    if (!filled.data[i]) continue;
    area += 1;
    sx += i % filled.width;
    sy += Math.floor(i / filled.width);
  }
  const r = (bw + bh) / 4;
  const fill = area / (Math.PI * r * r);
  const aspect = bw / bh;
  const sizeOk = Math.max(bw, bh) <= config.badgeMaxDiameterPx;
  if (sizeOk && aspect >= 0.8 && aspect <= 1.25 && fill >= config.badgeMinFillRatio) {
    const center: Vec2 = [filled.x0 + sx / area + 0.5, filled.y0 + sy / area + 0.5];
    return { t: "single", circle: { center, radius: r } };
  }
  // Several disks: measured against a circle spanning the longest side, the fill drops well below 1.
  const outerFill = area / (Math.PI * (Math.max(bw, bh) / 2) ** 2);
  if (Math.max(bw, bh) > config.badgeMinDiameterPx * 1.5 && outerFill < config.badgeMinFillRatio) {
    return { t: "multi" };
  }
  return Math.max(bw, bh) > config.badgeMaxDiameterPx ? { t: "large" } : { t: "none" };
}

/** The component with the glyph holes filled. */
function solidDisk(c: Component, imageWidth: number): Mask & { x0: number; y0: number } {
  return fillHoles(componentMask(c, imageWidth, 1));
}

/** Drops detections centered inside a larger badge (disk-colored parts of a glyph). */
function dropNested(circles: readonly Circle[]): Circle[] {
  return circles.filter(
    (c) =>
      !circles.some(
        (o) =>
          o !== c &&
          o.radius > c.radius &&
          Math.hypot(o.center[0] - c.center[0], o.center[1] - c.center[1]) < o.radius,
      ),
  );
}

function medianRadius(circles: readonly Circle[]): number | undefined {
  if (circles.length === 0) return undefined;
  const rs = circles.map((c) => c.radius).sort((a, b) => a - b);
  return rs[Math.floor(rs.length / 2)];
}

/** Touching badges: local maxima of the distance transform near the expected radius (S2 step 3). */
function splitTouching(
  c: Component,
  imageWidth: number,
  expected: number,
  config: ImporterConfig,
): { center: Vec2; radius: number }[] {
  const filled = solidDisk(c, imageWidth);
  const dt = distanceTransform(filled);
  const w = filled.width;
  const candidates: { i: number; v: number }[] = [];
  for (let i = 0; i < dt.length; i += 1) {
    const v = dt[i] ?? 0;
    if (v < expected * 0.75 || v > expected * 1.25) continue;
    if (isLocalMax(dt, w, filled.height, i)) candidates.push({ i, v });
  }
  candidates.sort((a, b) => b.v - a.v || a.i - b.i);
  const out: { center: Vec2; radius: number }[] = [];
  for (const { i, v } of candidates) {
    const center: Vec2 = [filled.x0 + (i % w) + 0.5, filled.y0 + Math.floor(i / w) + 0.5];
    if (out.some((o) => Math.hypot(o.center[0] - center[0], o.center[1] - center[1]) < expected)) {
      continue;
    }
    if (circleCoverage(filled, center, v) >= config.badgeMinFillRatio) {
      out.push({ center, radius: v });
    }
  }
  return out;
}

function isLocalMax(dt: Float32Array, w: number, h: number, i: number): boolean {
  const x = i % w;
  const y = Math.floor(i / w);
  const v = dt[i] ?? 0;
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const nx = x + dx;
      const ny = y + dy;
      if ((dx || dy) && nx >= 0 && ny >= 0 && nx < w && ny < h && (dt[ny * w + nx] ?? 0) > v) {
        return false;
      }
    }
  }
  return true;
}

function circleCoverage(m: Mask & { x0: number; y0: number }, center: Vec2, r: number): number {
  let inside = 0;
  let total = 0;
  for (let y = Math.floor(center[1] - r); y <= Math.ceil(center[1] + r); y += 1) {
    for (let x = Math.floor(center[0] - r); x <= Math.ceil(center[0] + r); x += 1) {
      if ((x + 0.5 - center[0]) ** 2 + (y + 0.5 - center[1]) ** 2 > r * r) continue;
      total += 1;
      const lx = x - m.x0;
      const ly = y - m.y0;
      if (lx >= 0 && ly >= 0 && lx < m.width && ly < m.height && m.data[ly * m.width + lx]) {
        inside += 1;
      }
    }
  }
  return total === 0 ? 0 : inside / total;
}

/** Reads glyph-white pixels from the class map's lightness channel. */
export type GlyphSampler = (x: number, y: number) => boolean;

/** Pixel sampler: true when the pixel is glyph white. */
export function glyphSampler(classes: ClassMap): GlyphSampler {
  return (x, y) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || iy < 0 || ix >= classes.width || iy >= classes.height) return false;
    return (classes.lightness[iy * classes.width + ix] ?? 0) >= GLYPH_MIN_LIGHTNESS;
  };
}

/**
 * Samples the glyph of a disk to a 24 × 24 bitmap: white pixels within `0.8 · r · scale` of the
 * (shifted) center, 3 × 3 nearest-neighbor supersampling per cell, majority vote.
 */
export function sampleGlyph(
  sampler: GlyphSampler,
  center: Vec2,
  radius: number,
  scale = 1,
  shift: Vec2 = [0, 0],
): Uint8Array {
  const half = 0.8 * radius * scale;
  const cell = (2 * half) / GLYPH_SIZE;
  const cx = center[0] + shift[0] * cell;
  const cy = center[1] + shift[1] * cell;
  const bits = new Uint8Array(GLYPH_SIZE * GLYPH_SIZE);
  for (let gy = 0; gy < GLYPH_SIZE; gy += 1) {
    for (let gx = 0; gx < GLYPH_SIZE; gx += 1) {
      let votes = 0;
      for (let sy = 0; sy < 3; sy += 1) {
        for (let sx = 0; sx < 3; sx += 1) {
          const px = cx - half + (gx + (sx + 0.5) / 3) * cell;
          const py = cy - half + (gy + (sy + 0.5) / 3) * cell;
          const inDisk = (px - cx) ** 2 + (py - cy) ** 2 <= half * half;
          if (inDisk && sampler(px, py)) votes += 1;
        }
      }
      bits[gy * GLYPH_SIZE + gx] = votes >= 5 ? 1 : 0;
    }
  }
  return bits;
}

/** Packs a 24 × 24 bitmap as base64 (row-major, most significant bit first). */
export function encodeGlyph(bits: Uint8Array): string {
  const bytes = new Uint8Array(bits.length / 8);
  bits.forEach((b, i) => {
    if (b) bytes[i >> 3] = (bytes[i >> 3] ?? 0) | (0x80 >> (i & 7));
  });
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

/** Unpacks {@link encodeGlyph}. */
export function decodeGlyph(base64: string): Uint8Array {
  const raw = atob(base64);
  const bits = new Uint8Array(raw.length * 8);
  for (let i = 0; i < bits.length; i += 1) {
    bits[i] = (raw.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
  }
  return bits;
}

function iou(a: Uint8Array, b: Uint8Array): number {
  let inter = 0;
  let union = 0;
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    inter += x & y;
    union += x | y;
  }
  return union === 0 ? 0 : inter / union;
}

/** Best template kind for a disk: ±1 cell shifts and scales {0.9, 1, 1.1} (S2 step 5). */
export function classifyGlyph(
  sampler: GlyphSampler,
  circle: { center: Vec2; radius: number },
  templates: readonly IconTemplate[],
  config: ImporterConfig,
): { kind: PoiKind; score: number } {
  const samples: Uint8Array[] = [];
  for (const scale of [0.9, 1, 1.1]) {
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        samples.push(sampleGlyph(sampler, circle.center, circle.radius, scale, [dx, dy]));
      }
    }
  }
  const bestByKind = new Map<PoiKind, number>();
  for (const t of templates) {
    const bits = decodeGlyph(t.bits);
    let best = 0;
    for (const s of samples) best = Math.max(best, iou(s, bits));
    bestByKind.set(t.kind, Math.max(best, bestByKind.get(t.kind) ?? 0));
  }
  const ranked = [...bestByKind.entries()].sort((a, b) => b[1] - a[1]);
  const [first, second] = ranked;
  if (!first) return { kind: "unknown", score: 0 };
  const margin = first[1] - (second?.[1] ?? 0);
  if (first[1] >= config.glyphMinScore && margin >= config.glyphMinMargin) {
    return { kind: first[0], score: first[1] };
  }
  return { kind: "unknown", score: first[1] };
}
