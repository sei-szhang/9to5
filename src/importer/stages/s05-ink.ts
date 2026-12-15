import type { ImporterConfig, Vec2 } from "../../core";
import { labelComponents, type Component } from "../lib/components";
import { simplifyPolyline } from "../lib/contour";
import { distanceTransform } from "../lib/distance";
import { createMask, drawLine, fillPolygon } from "../lib/mask";
import { mergeCollinear, segLength, type Seg } from "../lib/segments";
import { skeletonEdges, thin, type SkeletonEdge } from "../lib/skeleton";
import {
  ColorClass,
  type LeafCandidate,
  type Mask,
  type NonWall,
  type ObstacleDraft,
  type OverlayRegion,
  type RestrictedRegion,
  type StageContext,
} from "../types";
import type { ClassMap } from "./s01-classify";
import type { BadgeOutput } from "./s02-badges";
import { classifyStructures } from "./s05-structures";
import {
  bridgeBadges,
  cleanWalls,
  extendToRestricted,
  inkWalls,
  restrictedWalls,
  splitLeaves,
  type WallSeg,
} from "./s05-walls";

/** Ink pixels with this chroma or more, near an overlay's edge, are the overlay's edge stroke. */
const OVERLAY_EDGE_MIN_CHROMA = 45;
const OVERLAY_EDGE_BAND_PX = 4;
const DASH_MIN_CHAIN = 4;
/** Profiles whose lightest pixel is below this are on a tinted (overlay or gray) background. */
const WHITE_BACKGROUND_L = 90;
const DASH_MAX_ANGLE_DEG = 5;
const DASH_MAX_SPACING_CV = 0.3;

/**
 * Ink mask of S5 step 1: INK minus text, badges and overlay edge strokes, without specks.
 * Overlay edges are drawn in a dark shade of the overlay hue; black walls drawn over the
 * overlay keep their low chroma.
 */
export function inkMask(
  classes: ClassMap,
  textMask: Mask,
  badgeMask: Mask,
  overlays: readonly OverlayRegion[],
  config: ImporterConfig,
): Mask {
  const edge = overlayEdgeBand(classes.width, classes.height, overlays);
  const m = createMask(classes.width, classes.height);
  for (let i = 0; i < m.data.length; i += 1) {
    if (classes.data[i] !== ColorClass.INK || textMask.data[i] || badgeMask.data[i]) continue;
    if (isOverlayEdge(edge.data[i] ?? 0, classes.chroma[i] ?? 0, classes.lightness[i] ?? 0))
      continue;
    m.data[i] = 1;
  }
  for (const c of labelComponents(m).components) {
    if (c.area < config.minInkComponentPx) for (const p of c.pixels) m.data[p] = 0;
  }
  return m;
}

/** Band values: 1 = just inside an overlay outline, 2 = just outside it. */
const BAND_INSIDE = 1;
const BAND_OUTSIDE = 2;
/** Outside the outline, compression (WebP) desaturates the edge stroke: a lower chroma suffices. */
const OVERLAY_EDGE_OUTSIDE_MIN_CHROMA = 30;
/** Black wall pixels stay darker than this, also when blended with the edge stroke. */
const WALL_MAX_L = 20;

function isOverlayEdge(band: number, c: number, l: number): boolean {
  if (band === 0) return false;
  if (c >= OVERLAY_EDGE_MIN_CHROMA) return true;
  return band === BAND_OUTSIDE && c >= OVERLAY_EDGE_OUTSIDE_MIN_CHROMA && l > WALL_MAX_L;
}

/** Pixels within a few pixels of an overlay's outline, inside (1) or outside (2). */
function overlayEdgeBand(width: number, height: number, overlays: readonly OverlayRegion[]): Mask {
  const inside = createMask(width, height);
  for (const o of overlays) fillPolygon(inside, o.polygon);
  const outside: Mask = { width, height, data: inside.data.map((v) => 1 - v) };
  const dIn = distanceTransform(inside);
  const dOut = distanceTransform(outside);
  const band = createMask(width, height);
  for (let i = 0; i < band.data.length; i += 1) {
    const dI = dIn[i] ?? 0;
    const dO = dOut[i] ?? 0;
    if (dI > 0 && dI <= OVERLAY_EDGE_BAND_PX) band.data[i] = BAND_INSIDE;
    else if (dO > 0 && dO <= OVERLAY_EDGE_BAND_PX) band.data[i] = BAND_OUTSIDE;
  }
  return band;
}

/** Margin around a restricted stroke whose ink is the stroke's dark anti-aliased fringe. */
const RESTRICTED_BAND_MARGIN_PX = 2;

/**
 * Clears ink along restricted outlines. The walls there are represented by `restrictedWalls`; any
 * ink left in the stroke band is the stroke's fringe (WebP) or the hinge end of a leaf, which S5/S6
 * re-attach to the outline.
 */
function clearRestrictedBands(ink: Mask, restricted: readonly RestrictedRegion[]): void {
  const band = createMask(ink.width, ink.height);
  for (const r of restricted) {
    r.polygon.forEach((a, i) => {
      const b = r.polygon[(i + 1) % r.polygon.length] ?? a;
      drawLine(band, a, b, r.strokePx + 2 * RESTRICTED_BAND_MARGIN_PX);
    });
  }
  for (let i = 0; i < ink.data.length; i += 1) if (band.data[i]) ink.data[i] = 0;
}

/** Dashed dividers (S5 step 2): chains of short collinear dashes, removed from the ink mask. */
export function removeDashes(ink: Mask, config: ImporterConfig): NonWall[] {
  const dashes = labelComponents(ink).components.filter(
    (c) => Math.max(c.bbox.width, c.bbox.height) <= config.dashMaxLenPx,
  );
  const out: NonWall[] = [];
  for (const chain of dashChains(dashes, config)) {
    const centers = chain.map(center);
    const first = centers[0] ?? [0, 0];
    const last = centers[centers.length - 1] ?? first;
    out.push({ kind: "dashed-divider", a: first, b: last });
    for (const c of chain) for (const p of c.pixels) ink.data[p] = 0;
  }
  return out;
}

function center(c: Component): Vec2 {
  return [c.bbox.x + c.bbox.width / 2, c.bbox.y + c.bbox.height / 2];
}

function dashChains(dashes: readonly Component[], config: ImporterConfig): Component[][] {
  const chains: Component[][] = [];
  const used = new Set<Component>();
  const sorted = [...dashes].sort((a, b) => a.bbox.y - b.bbox.y || a.bbox.x - b.bbox.x);
  for (const start of sorted) {
    if (used.has(start)) continue;
    const horizontal = start.bbox.width >= start.bbox.height;
    const chain = [start];
    let cur = start;
    for (;;) {
      const next = nextDash(cur, sorted, horizontal, used, chain, config);
      if (!next) break;
      chain.push(next);
      cur = next;
    }
    if (chain.length >= DASH_MIN_CHAIN && regularSpacing(chain.map(center))) {
      for (const c of chain) used.add(c);
      chains.push(chain);
    }
  }
  return chains;
}

function nextDash(
  cur: Component,
  all: readonly Component[],
  horizontal: boolean,
  used: ReadonlySet<Component>,
  chain: readonly Component[],
  config: ImporterConfig,
): Component | undefined {
  const c0 = center(cur);
  let best: Component | undefined;
  let bestD = Infinity;
  for (const c of all) {
    if (used.has(c) || chain.includes(c)) continue;
    if (c.bbox.width >= c.bbox.height !== horizontal) continue;
    const p = center(c);
    const along = horizontal ? p[0] - c0[0] : p[1] - c0[1];
    const across = horizontal ? p[1] - c0[1] : p[0] - c0[0];
    if (along <= 0 || along > 3 * config.dashMaxLenPx) continue;
    if (Math.abs(Math.atan2(across, along)) > (DASH_MAX_ANGLE_DEG * Math.PI) / 180) continue;
    if (along < bestD) {
      bestD = along;
      best = c;
    }
  }
  return best;
}

function regularSpacing(centers: readonly Vec2[]): boolean {
  const gaps: number[] = [];
  for (let i = 1; i < centers.length; i += 1) {
    const a = centers[i - 1] ?? [0, 0];
    const b = centers[i] ?? [0, 0];
    gaps.push(Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const mean = gaps.reduce((s, g) => s + g, 0) / gaps.length;
  const sd = Math.sqrt(gaps.reduce((s, g) => s + (g - mean) ** 2, 0) / gaps.length);
  return mean > 0 && sd / mean < DASH_MAX_SPACING_CV;
}

/** Skeleton edges without short spurs at line ends and corners (S5 step 3). */
export function skeletonOf(ink: Mask, dt: Float32Array): SkeletonEdge[] {
  const edges = skeletonEdges(thin(ink));
  const key = (p: Vec2): string => `${String(p[0])},${String(p[1])}`;
  const degree = new Map<string, number>();
  for (const e of edges) {
    if (e.closed) continue;
    for (const p of [e.path[0], e.path[e.path.length - 1]]) {
      if (p) degree.set(key(p), (degree.get(key(p)) ?? 0) + 1);
    }
  }
  return edges.filter((e) => {
    if (e.closed || e.path.length < 2) return true;
    const a = e.path[0] ?? [0, 0];
    const b = e.path[e.path.length - 1] ?? [0, 0];
    const da = degree.get(key(a)) ?? 0;
    const db = degree.get(key(b)) ?? 0;
    if (da > 1 && db > 1) return true;
    if (da <= 1 && db <= 1) return true;
    const junction = da > 1 ? a : b;
    const w = dt[Math.floor(junction[1]) * ink.width + Math.floor(junction[0])] ?? 1;
    return e.path.length > 2 * w + 2;
  });
}

/** Straight segments fitted to skeleton edges, with stroke thickness from pixel coverage. */
export function fitSegments(
  edges: readonly SkeletonEdge[],
  classes: ClassMap,
  dt: Float32Array,
  epsilon: number,
): Seg[] {
  const out: Seg[] = [];
  for (const e of edges) {
    const path = e.closed ? [...e.path, e.path[0] ?? [0, 0]] : e.path;
    const pts = simplifyPolyline(path, epsilon);
    for (let i = 1; i < pts.length; i += 1) {
      const a = pts[i - 1] ?? [0, 0];
      const b = pts[i] ?? [0, 0];
      if (segLength({ a, b }) < 1) continue;
      out.push({ a, b, thickness: strokeThickness(classes, dt, a, b) });
    }
  }
  return out;
}

/**
 * Stroke thickness of a segment from anti-aliased coverage: the median over samples along the
 * segment of the summed darkness across a perpendicular profile, relative to the local
 * background. Sub-pixel accurate where the distance transform is not.
 */
export function strokeThickness(classes: ClassMap, dt: Float32Array, a: Vec2, b: Vec2): number {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len === 0) return 1;
  const ux = (b[0] - a[0]) / len;
  const uy = (b[1] - a[1]) / len;
  const sums: number[] = [];
  for (let t = Math.min(2, len / 2); t <= len - Math.min(2, len / 2); t += 1) {
    const cx = a[0] + ux * t;
    const cy = a[1] + uy * t;
    const half = (dt[Math.floor(cy) * classes.width + Math.floor(cx)] ?? 1) + 1.5;
    sums.push(profileCoverage(classes, cx, cy, -uy, ux, half));
  }
  if (sums.length === 0) return 1;
  sums.sort((p, q) => p - q);
  return Math.max(0.5, sums[Math.floor(sums.length / 2)] ?? 1);
}

function profileCoverage(
  classes: ClassMap,
  cx: number,
  cy: number,
  nx: number,
  ny: number,
  half: number,
): number {
  const values: number[] = [];
  for (let s = -half - 1.5; s <= half + 1.5; s += 1) {
    const x = Math.floor(cx + nx * s);
    const y = Math.floor(cy + ny * s);
    const inside = x >= 0 && y >= 0 && x < classes.width && y < classes.height;
    values.push(inside ? (classes.lightness[y * classes.width + x] ?? 100) : 100);
  }
  const background = Math.max(...values);
  if (background <= 0) return values.length;
  // On a colored background (an overlay) ink is tinted: its darkest pixel counts as full coverage.
  const darkest = Math.min(...values);
  const range = background < WHITE_BACKGROUND_L ? background - darkest : background;
  if (range <= 0) return 0;
  let sum = 0;
  for (let k = 1; k < values.length - 1; k += 1) {
    sum += Math.max(0, Math.min(1, (background - (values[k] ?? 0)) / range));
  }
  return sum;
}

/** Re-exported for the stage tests: the class of ink pixels. */
export const INK_CLASS = ColorClass.INK;

/** Output of S5. */
export interface InkOutput {
  readonly walls: WallSeg[];
  readonly leaves: LeafCandidate[];
  readonly obstacles: ObstacleDraft[];
  readonly nonWalls: NonWall[];
  /** Ink after removing text, badges, overlay edges, specks and dashes (S6 samples it). */
  readonly ink: Mask;
}

/** S5 — ink structures: walls, door-leaf candidates, obstacles, non-walls (doc 05 S5). */
export function extractInk(
  classes: ClassMap,
  badges: BadgeOutput,
  textMask: Mask,
  overlays: readonly OverlayRegion[],
  restricted: readonly RestrictedRegion[],
  config: ImporterConfig,
  ctx: StageContext,
): InkOutput {
  const ink = inkMask(classes, textMask, badges.mask, overlays, config);
  clearRestrictedBands(ink, restricted);
  const dashes = removeDashes(ink, config);
  const dt = distanceTransform(ink);
  const segs = fitSegments(skeletonOf(ink, dt), classes, dt, config.rdpEpsilonPx);
  const premerged = mergeCollinear(segs, 3, 2, config.mergeGapPx);
  const structures = classifyStructures(premerged, ink, config);
  const hidden = restrictedWalls(restricted);
  const { leaves, rest } = splitLeaves(structures.segments, badges.badges, hidden, config);
  const cleaned = extendToRestricted(inkWalls(cleanWalls(rest, config)), hidden);
  const bridged = bridgeBadges(cleaned, badges.badges, config, ctx);
  ctx.debugLayer("ink", ink);
  return {
    walls: [...bridged, ...hidden],
    leaves,
    obstacles: structures.obstacles,
    nonWalls: [...dashes, ...structures.nonWalls],
    ink,
  };
}
