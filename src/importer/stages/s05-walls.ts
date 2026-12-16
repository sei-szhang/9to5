import type { ImporterConfig, Vec2 } from "../../core";
import {
  angleDiff,
  collinear,
  lineDistance,
  mergeCollinear,
  segDistance,
  segAngle,
  segLength,
  snapToAxis,
  type Seg,
} from "../lib/segments";
import type { Badge, LeafCandidate, RestrictedRegion, StageContext, WallSegment } from "../types";

const DEG = Math.PI / 180;
const LEAF_MIN_ANGLE_DEG = 25;
const LEAF_MAX_ANGLE_DEG = 65;
const MERGE_MAX_ANGLE_DEG = 3;
const MERGE_MAX_OFFSET_PX = 2;
const SNAP_MAX_DEG = 2;
const BRIDGE_MAX_ANGLE_DEG = 5;
const BRIDGE_MAX_OFFSET_PX = 3;
const BRIDGE_EDGE_TOLERANCE_PX = 2;
const BRIDGED_CONFIDENCE = 0.8;
const RESTRICTED_WALL_CONFIDENCE = 0.6;
const WALL_CONFIDENCE = 0.9;

/** A wall in progress: a segment plus provenance. */
export interface WallSeg extends Seg {
  readonly confidence: number;
  /** True for walls taken from a restricted outline (the ink is hidden under the crimson stroke). */
  readonly restricted: boolean;
}

function dist(p: Vec2, q: Vec2): number {
  return Math.hypot(p[0] - q[0], p[1] - q[1]);
}

/** Distance from p to the nearest badge-mask circle edge (negative inside). */
function maskDistance(p: Vec2, badges: readonly Badge[], rimPx: number): number {
  let best = Infinity;
  for (const b of badges) best = Math.min(best, dist(p, b.center) - (b.radius + rimPx));
  return best;
}

/**
 * Door-leaf candidates (S5 step 6): segments of leaf length that meet the end of a straighter
 * segment at 25°–65°, or that end at a badge mask (hinge hidden: lower confidence).
 */
export function splitLeaves(
  segs: readonly Seg[],
  badges: readonly Badge[],
  restricted: readonly Seg[],
  config: ImporterConfig,
): { leaves: LeafCandidate[]; rest: Seg[] } {
  const leaves: LeafCandidate[] = [];
  const rest: Seg[] = [];
  for (const s of segs) {
    const leaf = asLeaf(s, segs, badges, config) ?? leafOnRestricted(s, restricted, config);
    if (leaf) leaves.push(leaf);
    else rest.push(s);
  }
  return { leaves, rest };
}

function asLeaf(
  s: Seg,
  segs: readonly Seg[],
  badges: readonly Badge[],
  config: ImporterConfig,
): LeafCandidate | undefined {
  const len = segLength(s);
  if (len < config.leafMinPx || len > config.leafMaxPx) return undefined;
  // Leaves are drawn at interior-wall weight; a heavy diagonal is an exterior wall piece.
  if (s.thickness >= config.exteriorMinThicknessPx) return undefined;
  for (const [hinge, tip] of [
    [s.a, s.b],
    [s.b, s.a],
  ] as const) {
    // A leaf's tip is free: a short wall piece between a jamb and a partition is not a leaf (D-062).
    const tipJoined = segs.some(
      (t) => t !== s && segDistance(tip, t) <= config.leafAttachTolPx + t.thickness / 2,
    );
    if (tipJoined) continue;
    const wall = segs.find(
      (t) =>
        t !== s &&
        segLength(t) >= len * 0.5 &&
        Math.min(dist(hinge, t.a), dist(hinge, t.b)) <= config.leafAttachTolPx + t.thickness / 2,
    );
    if (wall) {
      const angle = angleDiff(segAngle(s), segAngle(wall));
      if (angle >= LEAF_MIN_ANGLE_DEG * DEG && angle <= LEAF_MAX_ANGLE_DEG * DEG) {
        return { a: hinge, b: tip, thickness: s.thickness, masked: false, onRestricted: false };
      }
    }
    const diagonal = !isAxisAligned(s, 20);
    if (diagonal && maskDistance(hinge, badges, config.badgeRimPx) <= BRIDGE_EDGE_TOLERANCE_PX) {
      return { a: hinge, b: tip, thickness: s.thickness, masked: true, onRestricted: false };
    }
  }
  return undefined;
}

/** A leaf whose hinge lies on a restricted outline edge (the gap is hidden by the crimson stroke). */
function leafOnRestricted(
  s: Seg,
  edges: readonly Seg[],
  config: ImporterConfig,
): LeafCandidate | undefined {
  const len = segLength(s);
  if (len < config.leafMinPx || len > config.leafMaxPx) return undefined;
  if (s.thickness >= config.exteriorMinThicknessPx) return undefined;
  for (const [hinge, tip] of [
    [s.a, s.b],
    [s.b, s.a],
  ] as const) {
    for (const e of edges) {
      const angle = angleDiff(segAngle(s), segAngle(e));
      if (angle < LEAF_MIN_ANGLE_DEG * DEG || angle > LEAF_MAX_ANGLE_DEG * DEG) continue;
      if (segDistance(hinge, e) <= config.leafAttachTolPx + e.thickness / 2) {
        return { a: hinge, b: tip, thickness: s.thickness, masked: false, onRestricted: true };
      }
    }
  }
  return undefined;
}

function isAxisAligned(s: Seg, maxDeg: number): boolean {
  const a = segAngle(s);
  return angleDiff(a, 0) <= maxDeg * DEG || angleDiff(a, Math.PI / 2) <= maxDeg * DEG;
}

/** Wall cleanup of S5 step 7: length filter, merge, axis snap. */
export function cleanWalls(segs: readonly Seg[], config: ImporterConfig): Seg[] {
  const long = segs.filter((s) => segLength(s) >= config.minWallLenPx);
  const merged = mergeCollinear(long, MERGE_MAX_ANGLE_DEG, MERGE_MAX_OFFSET_PX, config.mergeGapPx);
  return merged.map((s) => snapToAxis(s, SNAP_MAX_DEG));
}

/**
 * Badge bridging (S5 step 7): joins collinear wall ends on opposite sides of a badge mask.
 * Unpaired wall ends at a mask are reported as W007.
 */
export function bridgeBadges(
  walls: readonly WallSeg[],
  badges: readonly Badge[],
  config: ImporterConfig,
  ctx: StageContext,
): WallSeg[] {
  let out = [...walls];
  for (const badge of badges) {
    const radius = badge.radius + config.badgeRimPx;
    const atMask = (p: Vec2): boolean => dist(p, badge.center) <= radius + BRIDGE_EDGE_TOLERANCE_PX;
    const ends = out.flatMap((w) => [w.a, w.b].filter(atMask).map((p) => ({ w, p })));
    const paired = new Set<WallSeg>();
    for (const e of ends) {
      if (paired.has(e.w)) continue;
      const partner = ends.find(
        (f) =>
          f.w !== e.w &&
          !paired.has(f.w) &&
          collinear(e.w, f.w, BRIDGE_MAX_ANGLE_DEG, BRIDGE_MAX_OFFSET_PX) &&
          lineDistance(badge.center, e.w) <= radius &&
          dist(e.p, f.p) > radius,
      );
      if (!partner) continue;
      paired.add(e.w).add(partner.w);
      const joined = mergeCollinear(
        [e.w, partner.w],
        BRIDGE_MAX_ANGLE_DEG,
        BRIDGE_MAX_OFFSET_PX,
        Infinity,
      )[0];
      if (!joined) continue;
      out = out.filter((w) => w !== e.w && w !== partner.w);
      out.push({
        ...joined,
        confidence: Math.min(e.w.confidence, partner.w.confidence) * BRIDGED_CONFIDENCE,
        restricted: e.w.restricted && partner.w.restricted,
      });
    }
    for (const e of ends) {
      if (!paired.has(e.w))
        ctx.warn("W007", "A wall end hidden by a badge could not be bridged.", e.p);
    }
  }
  return out;
}

/** Walls hidden under restricted outlines: the outline's edges, at its stroke width. */
export function restrictedWalls(restricted: readonly RestrictedRegion[]): WallSeg[] {
  return restricted.flatMap((r) =>
    r.polygon.map((a, i) => ({
      a,
      b: r.polygon[(i + 1) % r.polygon.length] ?? a,
      thickness: r.strokePx,
      confidence: RESTRICTED_WALL_CONFIDENCE,
      restricted: true,
    })),
  );
}

/** Final wall list with ids and kinds (S5 step 7: exterior if thick). */
export function toWallSegments(walls: readonly WallSeg[], config: ImporterConfig): WallSegment[] {
  const sorted = [...walls].sort(
    (p, q) =>
      Math.min(p.a[1], p.b[1]) - Math.min(q.a[1], q.b[1]) ||
      Math.min(p.a[0], p.b[0]) - Math.min(q.a[0], q.b[0]),
  );
  return sorted.map((w, i) => ({
    id: `wall-${String(i + 1).padStart(3, "0")}`,
    a: w.a,
    b: w.b,
    thickness: w.thickness,
    kind: w.thickness >= config.exteriorMinThicknessPx ? "exterior" : "interior",
    confidence: w.confidence,
  }));
}

/** Plain ink walls with default confidence. */
export function inkWalls(segs: readonly Seg[]): WallSeg[] {
  return segs.map((s) => ({ ...s, confidence: WALL_CONFIDENCE, restricted: false }));
}

/** Extra reach beyond half a restricted stroke when extending a wall end to the outline. */
const RESTRICTED_EXTEND_MARGIN_PX = 6;
const RESTRICTED_COLLINEAR_OFFSET_PX = 3;

/**
 * Extends wall ends that stop short of a restricted outline (its band of ink was cleared) to the
 * outline: to the crossing with an edge line, or along a collinear edge to its nearest vertex.
 */
export function extendToRestricted(
  walls: readonly WallSeg[],
  hidden: readonly WallSeg[],
): WallSeg[] {
  if (hidden.length === 0) return [...walls];
  return walls.map((w) => {
    const a = extendEnd(w.a, w.b, hidden);
    const b = extendEnd(w.b, w.a, hidden);
    return a === w.a && b === w.b ? w : { ...w, a, b };
  });
}

function extendEnd(end: Vec2, other: Vec2, hidden: readonly WallSeg[]): Vec2 {
  const len = dist(end, other);
  if (len === 0) return end;
  const dir: Vec2 = [(end[0] - other[0]) / len, (end[1] - other[1]) / len];
  let best = end;
  let bestT = Infinity;
  for (const e of hidden) {
    const reach = e.thickness / 2 + RESTRICTED_EXTEND_MARGIN_PX;
    for (const target of extensionTargets(end, dir, e)) {
      const t = (target[0] - end[0]) * dir[0] + (target[1] - end[1]) * dir[1];
      if (t > 0 && t <= reach && t < bestT) {
        bestT = t;
        best = [end[0] + dir[0] * t, end[1] + dir[1] * t];
      }
    }
  }
  return best;
}

/** Candidate points: the crossing with the edge line (on the edge), or collinear edge vertices. */
function extensionTargets(end: Vec2, dir: Vec2, e: Seg): Vec2[] {
  const q: Vec2 = [e.b[0] - e.a[0], e.b[1] - e.a[1]];
  const den = dir[0] * q[1] - dir[1] * q[0];
  if (Math.abs(den) > 1e-6 * Math.hypot(q[0], q[1])) {
    const w: Vec2 = [e.a[0] - end[0], e.a[1] - end[1]];
    const k = (w[0] * q[1] - w[1] * q[0]) / den;
    const p: Vec2 = [end[0] + dir[0] * k, end[1] + dir[1] * k];
    return segDistance(p, e) <= e.thickness / 2 + 1 ? [p] : [];
  }
  return [e.a, e.b].filter(
    (v) =>
      Math.abs((v[0] - end[0]) * dir[1] - (v[1] - end[1]) * dir[0]) <=
      RESTRICTED_COLLINEAR_OFFSET_PX,
  );
}
