import type { ImporterConfig, Rect, Vec2 } from "../../core";
import { fillHoles, labelComponents } from "../lib/components";
import {
  angleDiff,
  collinear,
  mergeCollinear,
  project,
  segAngle,
  segDistance,
  segLength,
  snapToAxis,
  type Seg,
} from "../lib/segments";
import type { Mask, NonWall, ObstacleDraft } from "../types";

const DEG = Math.PI / 180;
const STAIR_MAX_ANGLE_DEG = 10;
const STAIR_LENGTH_TOLERANCE = 0.25;
const STAIR_MAX_SPACING_CV = 0.3;
const FRAME_TOLERANCE_PX = 3;
const TREAD_REJOIN_GAP_PX = 8;
const TREAD_REJOIN_ANGLE_DEG = 6;
const DETAIL_MAX_ANGLE_DEG = 5;
const DETAIL_MAX_OFFSET_PX = 10;
const DETAIL_MIN_SHARE = 0.8;

/** Obstacles found in S5 step 5 and the segments that remain. */
export interface StructureResult {
  readonly obstacles: ObstacleDraft[];
  readonly nonWalls: NonWall[];
  readonly segments: Seg[];
}

function rectPolygon(r: Rect): Vec2[] {
  return [
    [r.x, r.y],
    [r.x + r.width, r.y],
    [r.x + r.width, r.y + r.height],
    [r.x, r.y + r.height],
  ];
}

function segBounds(segs: readonly Seg[]): Rect {
  const xs = segs.flatMap((s) => [s.a[0], s.b[0]]);
  const ys = segs.flatMap((s) => [s.a[1], s.b[1]]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

function inRect(p: Vec2, r: Rect, pad: number): boolean {
  return (
    p[0] >= r.x - pad &&
    p[0] <= r.x + r.width + pad &&
    p[1] >= r.y - pad &&
    p[1] <= r.y + r.height + pad
  );
}

function segInRect(s: Seg, r: Rect, pad: number): boolean {
  return inRect(s.a, r, pad) && inRect(s.b, r, pad);
}

/**
 * Removes segments that lie inside an obstacle, except pieces of a longer wall running along it
 * (a column on a wall keeps the wall continuous).
 */
function removeInside(segs: readonly Seg[], r: Rect, pad: number): Seg[] {
  const outside = segs.filter((s) => !segInRect(s, r, pad));
  return segs.filter(
    (s) =>
      !segInRect(s, r, pad) ||
      outside.some((o) => collinear(s, o, 3, 2) && segDistance(s.a, o) + segDistance(s.b, o) < 30),
  );
}

/** Stair treads: ≥ 4 near-parallel segments of similar length at regular spacing (S5 step 5). */
export function findStairs(segs: readonly Seg[], config: ImporterConfig): Rect[] {
  // Treads crossed by a travel arrow are split into pieces: rejoin them for grouping.
  // Pieces bend near junctions in the skeleton: snap them to the axis before rejoining.
  const thin = segs
    .filter((s) => s.thickness < config.exteriorMinThicknessPx && segLength(s) >= 3)
    .map((s) => snapToAxis(s, TREAD_REJOIN_ANGLE_DEG));
  const candidates = mergeCollinear(thin, 3, 1.5, TREAD_REJOIN_GAP_PX).filter(
    (s) => segLength(s) >= 6,
  );
  const used = new Set<Seg>();
  const out: Rect[] = [];
  for (const s of candidates) {
    if (used.has(s)) continue;
    const group = candidates.filter(
      (t) =>
        !used.has(t) &&
        angleDiff(segAngle(s), segAngle(t)) <= STAIR_MAX_ANGLE_DEG * DEG &&
        Math.abs(segLength(t) - segLength(s)) <= STAIR_LENGTH_TOLERANCE * segLength(s) &&
        sideBySide(s, t),
    );
    const run = regularRun(group, s, config);
    if (run.length < config.stairMinTreads) continue;
    for (const t of run) used.add(t);
    out.push(segBounds(run));
  }
  return out;
}

/** Overlap of t's projection onto s's span (treads stand side by side). */
function sideBySide(s: Seg, t: Seg): boolean {
  const ta = project(t.a, s);
  const tb = project(t.b, s);
  return Math.max(ta, tb) > 0.2 && Math.min(ta, tb) < 0.8;
}

/** The longest chain of segments from `seed` whose neighbors are ≤ stairMaxSpacingPx apart. */
function regularRun(group: readonly Seg[], seed: Seg, config: ImporterConfig): Seg[] {
  const normal: Vec2 = [-(seed.b[1] - seed.a[1]), seed.b[0] - seed.a[0]];
  const len = Math.hypot(normal[0], normal[1]) || 1;
  const offset = (t: Seg): number =>
    (((t.a[0] + t.b[0]) / 2) * normal[0] + ((t.a[1] + t.b[1]) / 2) * normal[1]) / len;
  const sorted = [...group].sort((a, b) => offset(a) - offset(b));
  let best: Seg[] = [];
  let run: Seg[] = [];
  for (const t of sorted) {
    const prev = run[run.length - 1];
    const gap = prev ? offset(t) - offset(prev) : 0;
    if (prev && (gap > config.stairMaxSpacingPx || gap < 1.5)) run = [];
    run.push(t);
    while (!spacingRegular(run.map(offset))) run.shift();
    if (run.includes(seed) && run.length > best.length) best = [...run];
  }
  return best;
}

function spacingRegular(offsets: readonly number[]): boolean {
  if (offsets.length < 3) return true;
  const gaps = offsets.slice(1).map((o, i) => o - (offsets[i] ?? 0));
  const mean = gaps.reduce((s, g) => s + g, 0) / gaps.length;
  const sd = Math.sqrt(gaps.reduce((s, g) => s + (g - mean) ** 2, 0) / gaps.length);
  return mean > 0 && sd / mean < STAIR_MAX_SPACING_CV;
}

/** Framed shafts: two crossing diagonals whose bounding box has edges on all four sides. */
export function findShafts(segs: readonly Seg[]): Rect[] {
  const diagonals = segs.filter((s) => {
    const a = segAngle(s);
    return angleDiff(a, 0) > 20 * DEG && angleDiff(a, Math.PI / 2) > 20 * DEG && segLength(s) >= 8;
  });
  const out: Rect[] = [];
  for (let i = 0; i < diagonals.length; i += 1) {
    for (let j = i + 1; j < diagonals.length; j += 1) {
      const d1 = diagonals[i];
      const d2 = diagonals[j];
      if (!d1 || !d2 || !crosses(d1, d2)) continue;
      const box = segBounds([d1, d2]);
      if (framed(segs, box)) out.push(box);
    }
  }
  return out;
}

function crosses(s: Seg, t: Seg): boolean {
  const o = (p: Vec2, q: Vec2, r: Vec2): number =>
    Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(s.a, s.b, t.a) * o(s.a, s.b, t.b) < 0 && o(t.a, t.b, s.a) * o(t.a, t.b, s.b) < 0;
}

function framed(segs: readonly Seg[], box: Rect): boolean {
  const sides: [Vec2, Vec2][] = [
    [
      [box.x, box.y],
      [box.x + box.width, box.y],
    ],
    [
      [box.x + box.width, box.y],
      [box.x + box.width, box.y + box.height],
    ],
    [
      [box.x, box.y + box.height],
      [box.x + box.width, box.y + box.height],
    ],
    [
      [box.x, box.y],
      [box.x, box.y + box.height],
    ],
  ];
  let found = 0;
  for (const [a, b] of sides) {
    const side = { a, b, thickness: 1 };
    const near = segs.some(
      (s) =>
        segLength(s) >= 4 &&
        angleDiff(segAngle(s), segAngle(side)) < 10 * DEG &&
        segDistance(s.a, side) <= FRAME_TOLERANCE_PX &&
        segDistance(s.b, side) <= FRAME_TOLERANCE_PX,
    );
    if (near) found += 1;
  }
  return found >= 3;
}

/** Columns: small enclosed holes in the ink (hollow squares), as rectangles around their stroke. */
export function findColumns(ink: Mask, config: ImporterConfig): Rect[] {
  const filled = fillHoles(ink);
  const holes: Mask = {
    width: ink.width,
    height: ink.height,
    data: new Uint8Array(ink.data.length),
  };
  for (let i = 0; i < ink.data.length; i += 1)
    if (filled.data[i] && !ink.data[i]) holes.data[i] = 1;
  const out: Rect[] = [];
  for (const h of labelComponents(holes, 4).components) {
    const side = Math.max(h.bbox.width, h.bbox.height);
    const aspect = h.bbox.width / h.bbox.height;
    if (side + 2 > config.columnMaxSidePx || aspect < 0.3 || aspect > 3.3) continue;
    if (h.area < 0.7 * h.bbox.width * h.bbox.height) continue;
    out.push({
      x: h.bbox.x - 1,
      y: h.bbox.y - 1,
      width: h.bbox.width + 2,
      height: h.bbox.height + 2,
    });
  }
  return out;
}

/**
 * A curved flight fans out, so its tread groups come out as overlapping boxes: one stair assembly.
 * Flights that only touch (two runs at a landing) stay separate (D-062).
 */
function mergeOverlapping(rects: readonly Rect[]): Rect[] {
  const out = [...rects];
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < out.length && !merged; i += 1) {
      for (let j = i + 1; j < out.length && !merged; j += 1) {
        const a = out[i];
        const b = out[j];
        if (!a || !b) continue;
        const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
        const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
        if (w <= 2 || h <= 2) continue;
        const x = Math.min(a.x, b.x);
        const y = Math.min(a.y, b.y);
        out[i] = {
          x,
          y,
          width: Math.max(a.x + a.width, b.x + b.width) - x,
          height: Math.max(a.y + a.height, b.y + b.height) - y,
        };
        out.splice(j, 1);
        merged = true;
      }
    }
  }
  return out;
}

/** Thin lines running parallel to a thicker one nearby (S5 step 5, detail contours). */
export function splitDetails(
  segs: readonly Seg[],
  config: ImporterConfig,
): { details: Seg[]; rest: Seg[] } {
  const details: Seg[] = [];
  const rest: Seg[] = [];
  for (const s of segs) {
    if (s.thickness >= config.detailMaxThicknessPx) {
      rest.push(s);
      continue;
    }
    const guide = segs.some(
      (t) =>
        t !== s &&
        t.thickness >= config.detailMaxThicknessPx &&
        angleDiff(segAngle(s), segAngle(t)) <= DETAIL_MAX_ANGLE_DEG * DEG &&
        coveredShare(s, t) >= DETAIL_MIN_SHARE,
    );
    (guide ? details : rest).push(s);
  }
  return { details, rest };
}

function coveredShare(s: Seg, t: Seg): number {
  const n = Math.max(2, Math.ceil(segLength(s)));
  let covered = 0;
  for (let k = 0; k <= n; k += 1) {
    const p: Vec2 = [s.a[0] + ((s.b[0] - s.a[0]) * k) / n, s.a[1] + ((s.b[1] - s.a[1]) * k) / n];
    const u = project(p, t);
    if (u >= 0 && u <= 1 && segDistance(p, t) <= DETAIL_MAX_OFFSET_PX) covered += 1;
  }
  return covered / (n + 1);
}

function touchesRect(s: Seg, r: Rect, pad: number): boolean {
  const n = Math.max(1, Math.ceil(segLength(s)));
  for (let k = 0; k <= n; k += 1) {
    const p: Vec2 = [s.a[0] + ((s.b[0] - s.a[0]) * k) / n, s.a[1] + ((s.b[1] - s.a[1]) * k) / n];
    if (inRect(p, r, pad)) return true;
  }
  return false;
}

/** Grows a tread group's box by the frame and tread pieces that touch it. */
function growFrame(segs: readonly Seg[], start: Rect): Rect {
  const limit = 2 * Math.max(start.width, start.height);
  let box = start;
  for (let k = 0; k < 4; k += 1) {
    const touching = segs.filter(
      (s) => segLength(s) <= limit && touchesRect(s, box, FRAME_TOLERANCE_PX),
    );
    const next = segBounds([
      ...touching,
      { a: [box.x, box.y], b: [box.x + box.width, box.y + box.height], thickness: 0 },
    ]);
    if (
      next.width === box.width &&
      next.height === box.height &&
      next.x === box.x &&
      next.y === box.y
    )
      break;
    box = next;
  }
  return box;
}

/** Runs the obstacle detectors in the order of S5 step 5 and removes what they explain. */
export function classifyStructures(
  segs: readonly Seg[],
  ink: Mask,
  config: ImporterConfig,
): StructureResult {
  const obstacles: ObstacleDraft[] = [];
  let rest = [...segs];
  const frames: Rect[] = [];
  for (const r of findStairs(rest, config)) {
    const frame = growFrame(rest, r);
    frames.push(frame);
    rest = removeInside(rest, frame, FRAME_TOLERANCE_PX);
  }
  for (const f of mergeOverlapping(frames)) {
    obstacles.push({ kind: "stair-treads", polygon: rectPolygon(f) });
  }
  for (const r of findShafts(rest)) {
    obstacles.push({ kind: "shaft", polygon: rectPolygon(r) });
    rest = removeInside(rest, r, FRAME_TOLERANCE_PX);
  }
  const inObstacle = (r: Rect): boolean =>
    obstacles.some((o) => {
      const box = segBounds([
        { a: o.polygon[0] ?? [0, 0], b: o.polygon[2] ?? [0, 0], thickness: 0 },
      ]);
      return inRect([r.x + r.width / 2, r.y + r.height / 2], box, 1);
    });
  for (const r of findColumns(ink, config).filter((c) => !inObstacle(c))) {
    obstacles.push({ kind: "column", polygon: rectPolygon(r) });
    // A pier attached to a wall keeps its outline as wall ink so the wall stays closed (D-062).
    const attached = rest.some((s) => !segInRect(s, r, 2) && touchesRect(s, r, 2));
    if (!attached) rest = removeInside(rest, r, 2);
  }
  const { details, rest: remaining } = splitDetails(rest, config);
  const nonWalls: NonWall[] = details.map((d) => ({ kind: "detail", a: d.a, b: d.b }));
  return { obstacles, nonWalls, segments: remaining };
}
