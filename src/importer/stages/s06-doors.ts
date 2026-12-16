import type { ImporterConfig, Vec2 } from "../../core";
import {
  angleDiff,
  lineDistance,
  project,
  segAngle,
  segDistance,
  segLength,
} from "../lib/segments";
import type { DoorDraft, LeafCandidate, Mask, StageContext } from "../types";
import type { WallSeg } from "./s05-walls";

const DEG = Math.PI / 180;
const GAP_MAX_ANGLE_DEG = 8;
const GAP_MAX_OFFSET_PX = 3;
const CONNECT_TOLERANCE_PX = 3;
const LEAF_AT_GAP_TOLERANCE_PX = 5;
const GAP_MAX_INK_SHARE = 0.2;
const OPENING_CONFIDENCE = 0.6;
const MASKED_PENALTY = 0.8;

/** A wall end; `free` when it touches no other wall. */
interface FreeEnd {
  readonly wall: WallSeg;
  readonly p: Vec2;
  /** False at a corner or T-junction: such an end only hosts a gap with a leaf attached (D-062). */
  readonly free: boolean;
  /** Unit vector pointing out of the wall at this end. */
  readonly out: Vec2;
}

/** A door with references to its host walls (ids are assigned after S6). */
export interface DoorFound extends Omit<DoorDraft, "id" | "hostWallIds" | "leadsOutside"> {
  readonly hosts: readonly WallSeg[];
}

/** Output of S6. */
export interface DoorOutput {
  readonly doors: DoorFound[];
  /** Walls after doors were cut into restricted outlines and gap-less leaves became walls. */
  readonly walls: WallSeg[];
}

function sub(a: Vec2, b: Vec2): Vec2 {
  return [a[0] - b[0], a[1] - b[1]];
}

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function unit(v: Vec2): Vec2 {
  const l = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / l, v[1] / l];
}

/** S6 — doors and openings from wall gaps and leaves (doc 05 S6). */
export function detectDoors(
  inWalls: readonly WallSeg[],
  inLeaves: readonly LeafCandidate[],
  ink: Mask,
  config: ImporterConfig,
  ctx: StageContext,
): DoorOutput {
  const [walls, leaves] = promoteLeaves(inWalls, inLeaves, config);
  const used = new Set<LeafCandidate>();
  const doors: DoorFound[] = [];
  const ends = wallEnds(walls);
  const paired = new Set<FreeEnd>();
  for (const [e1, e2] of gapPairs(ends, ink, config, leaves)) {
    paired.add(e1).add(e2);
    doors.push(classifyGap(e1, e2, leaves, used));
  }
  for (const e of ends) {
    if (paired.has(e)) continue;
    const promoted: LeafCandidate[] = [];
    const jamb = jambAcross(e, walls, ink, config, leaves, promoted);
    if (!jamb || doors.some((d) => dist(d.center, mid(e.p, jamb.p)) < config.gapMinPx)) continue;
    const door = classifyGap(e, jamb, [...leaves, ...promoted], used);
    if (door.kind === "opening") continue;
    doors.push(door);
    for (const l of promoted) if (used.has(l)) dropWall(walls, l);
  }
  let out = [...walls];
  for (const leaf of leaves.filter((l) => !used.has(l) && l.onRestricted)) {
    const cut = cutRestricted(out, leaf, config);
    if (!cut) continue;
    used.add(leaf);
    out = cut.walls;
    doors.push(cut.door);
  }
  for (const leaf of leaves.filter((l) => !used.has(l))) {
    out.push({
      a: leaf.a,
      b: leaf.b,
      thickness: leaf.thickness,
      confidence: 0.5,
      restricted: false,
    });
  }
  for (const d of doors.filter((x) => x.hosts.length < 2)) {
    ctx.warn("W008", "Door without a pair of host walls (low confidence).", d.center);
  }
  doors.sort((a, b) => a.center[1] - b.center[1] || a.center[0] - b.center[0]);
  return { doors, walls: out };
}

/**
 * Wall ends of ink walls (S6 step 1), flagged `free` when they touch no other wall. A door next to a
 * partition ends on a T-junction, so joined ends are kept too and need a leaf (D-062).
 */
function wallEnds(walls: readonly WallSeg[]): FreeEnd[] {
  const out: FreeEnd[] = [];
  for (const w of walls) {
    if (w.restricted) continue;
    for (const [p, q] of [
      [w.a, w.b],
      [w.b, w.a],
    ] as const) {
      const touches = walls.some(
        (o) =>
          o !== w && segDistance(p, o) <= Math.max(CONNECT_TOLERANCE_PX, o.thickness / 2 + 1.5),
      );
      out.push({ wall: w, p, out: unit(sub(p, q)), free: !touches });
    }
  }
  return out;
}

/** Facing, collinear free ends with a clear gap between them, closest first (S6 step 2). */
function gapPairs(
  ends: readonly FreeEnd[],
  ink: Mask,
  config: ImporterConfig,
  leaves: readonly LeafCandidate[],
): [FreeEnd, FreeEnd][] {
  const leafAt = (e: FreeEnd): boolean =>
    leaves.some((l) => dist(l.a, e.p) <= LEAF_AT_GAP_TOLERANCE_PX);
  const candidates: { e1: FreeEnd; e2: FreeEnd; d: number }[] = [];
  for (let i = 0; i < ends.length; i += 1) {
    for (let j = i + 1; j < ends.length; j += 1) {
      const e1 = ends[i];
      const e2 = ends[j];
      if (!e1 || !e2 || e1.wall === e2.wall) continue;
      if (!(e1.free && e2.free) && !leafAt(e1) && !leafAt(e2)) continue;
      if (isGap(e1, e2, ink, config)) candidates.push({ e1, e2, d: dist(e1.p, e2.p) });
    }
  }
  candidates.sort((a, b) => a.d - b.d);
  const taken = new Set<FreeEnd>();
  const out: [FreeEnd, FreeEnd][] = [];
  for (const c of candidates) {
    if (taken.has(c.e1) || taken.has(c.e2)) continue;
    taken.add(c.e1).add(c.e2);
    out.push([c.e1, c.e2]);
  }
  return out;
}

const LEAF_MAX_PX = 40;
/** Wall pieces shorter than this (px) next to a gap are jamb stubs with a skewed direction. */
const SKEW_STUB_PX = 10;

function dropWall(walls: WallSeg[], leaf: LeafCandidate): void {
  const i = walls.findIndex(
    (w) => (w.a === leaf.a && w.b === leaf.b) || (w.a === leaf.b && w.b === leaf.a),
  );
  if (i >= 0) walls.splice(i, 1);
}

/**
 * Short diagonal strokes hanging off a wall end with a free tip are door leaves even when S5 kept
 * them as walls because they touch the jamb stub (arc-free leaves of the fixture suite, D-062).
 */
function promoteLeaves(
  walls: readonly WallSeg[],
  leaves: readonly LeafCandidate[],
  config: ImporterConfig,
): [WallSeg[], LeafCandidate[]] {
  const keep: WallSeg[] = [];
  const out: LeafCandidate[] = [];
  for (const l of leaves) {
    if (continuesWall(l, walls, config)) {
      keep.push({ a: l.a, b: l.b, thickness: l.thickness, confidence: 0.8, restricted: false });
    } else out.push(l);
  }
  const pool = [...walls, ...keep];
  const touching = (p: Vec2, self: WallSeg): WallSeg[] =>
    walls.filter((o) => o !== self && segDistance(p, o) <= o.thickness / 2 + 1.5);
  for (const w of walls) {
    const len = segLength(w);
    const nearLeaf = (p: Vec2): boolean =>
      leaves.some((l) => dist(l.a, p) <= LEAF_AT_GAP_TOLERANCE_PX);
    const leaf =
      len >= config.gapMinPx && len <= LEAF_MAX_PX && !nearLeaf(w.a) && !nearLeaf(w.b)
        ? asLeaf(w, touching)
        : undefined;
    if (leaf && !continuesWall(leaf, pool, config)) out.push(leaf);
    else keep.push(w);
  }
  return [keep, out];
}

/**
 * A "leaf" in line with a wall across a door-sized gap is the other wall piece of a diagonal door
 * jamb, not a leaf (D-062).
 */
function continuesWall(
  l: LeafCandidate,
  walls: readonly { a: Vec2; b: Vec2 }[],
  config: ImporterConfig,
): boolean {
  if (l.onRestricted || l.masked) return false;
  return walls.some((w) => {
    if (w.a === l.a || angleDiff(segAngle(w), segAngle(l)) > GAP_MAX_ANGLE_DEG * DEG) return false;
    return [
      [l.a, l.b],
      [l.b, l.a],
    ].some(([p, q]) => {
      if (!p || !q || lineDistance(p, w) > GAP_MAX_OFFSET_PX) return false;
      const d = Math.min(dist(p, w.a), dist(p, w.b));
      return (
        d >= config.gapMinPx && d <= config.gapMaxPx && d < Math.min(dist(q, w.a), dist(q, w.b))
      );
    });
  });
}

function asLeaf(
  w: WallSeg,
  touching: (p: Vec2, self: WallSeg) => WallSeg[],
): LeafCandidate | undefined {
  for (const [hinge, tip] of [
    [w.a, w.b],
    [w.b, w.a],
  ] as const) {
    const atHinge = touching(hinge, w);
    if (atHinge.length === 0 || touching(tip, w).length > 0) continue;
    const diagonal = atHinge.every((o) => {
      const d = angleDiff(segAngle(o), segAngle(w)) / DEG;
      return d >= 25 && d <= 65;
    });
    if (diagonal) {
      return { a: hinge, b: tip, thickness: w.thickness, masked: false, onRestricted: false };
    }
  }
  return undefined;
}

/**
 * A short stroke with a free tip hinged at `q` and at least 20° off the gap direction: a leaf that
 * S5 kept as a wall because it meets the wall at a right angle (D-062).
 */
function strokeAt(
  q: Vec2,
  gapDir: Vec2,
  walls: readonly WallSeg[],
  self: WallSeg,
): LeafCandidate | undefined {
  const gapAngle = Math.atan2(gapDir[1], gapDir[0]);
  for (const w of walls) {
    if (w === self || segLength(w) > LEAF_MAX_PX) continue;
    const [hinge, tip] = dist(w.a, q) <= dist(w.b, q) ? [w.a, w.b] : [w.b, w.a];
    if (dist(hinge, q) > LEAF_AT_GAP_TOLERANCE_PX) continue;
    if (angleDiff(segAngle(w), gapAngle) < 20 * DEG) continue;
    const tipFree = walls.every((o) => o === w || segDistance(tip, o) > o.thickness / 2 + 1.5);
    if (tipFree)
      return { a: hinge, b: tip, thickness: w.thickness, masked: false, onRestricted: false };
  }
  return undefined;
}

function mid(a: Vec2, b: Vec2): Vec2 {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

/**
 * The far jamb of a gap whose other side is not a collinear wall end but the side of another wall
 * (a door beside a partition): march out of the end until ink, then require a leaf hinged at either
 * side (D-062).
 */
function isGap(e1: FreeEnd, e2: FreeEnd, ink: Mask, config: ImporterConfig): boolean {
  const d = dist(e1.p, e2.p);
  if (d < config.gapMinPx || d > config.gapMaxPx) return false;
  return facing(e1, e2) && inkShare(ink, e1.p, e2.p) <= GAP_MAX_INK_SHARE;
}

/** First ink pixel straight out of a wall end, within the largest door gap. */
function firstInk(e: FreeEnd, ink: Mask, config: ImporterConfig): Vec2 | undefined {
  const start = e.wall.thickness / 2 + 2;
  for (let t = start; t <= config.gapMaxPx + start; t += 1) {
    const x = Math.round(e.p[0] + e.out[0] * t);
    const y = Math.round(e.p[1] + e.out[1] * t);
    if (x < 0 || y < 0 || x >= ink.width || y >= ink.height) return undefined;
    if (ink.data[y * ink.width + x]) {
      return [e.p[0] + e.out[0] * (t - 0.5), e.p[1] + e.out[1] * (t - 0.5)];
    }
  }
  return undefined;
}

function nearestWall(p: Vec2, walls: readonly WallSeg[], skip: WallSeg): WallSeg | undefined {
  let host: WallSeg | undefined;
  let best = Infinity;
  for (const w of walls) {
    const d = segDistance(p, w);
    if (w !== skip && d < best) [host, best] = [w, d];
  }
  return host && best <= LEAF_AT_GAP_TOLERANCE_PX + host.thickness * 2 ? host : undefined;
}

function jambAcross(
  e: FreeEnd,
  walls: readonly WallSeg[],
  ink: Mask,
  config: ImporterConfig,
  leaves: readonly LeafCandidate[],
  promoted: LeafCandidate[],
): FreeEnd | undefined {
  // Specks and text remnants are too short to be the wall side of a door.
  if (segLength(e.wall) < config.gapMinPx) return undefined;
  const p = firstInk(e, ink, config);
  if (!p || dist(p, e.p) < config.gapMinPx) return undefined;
  const hinged = (q: Vec2): boolean => leaves.some((l) => dist(l.a, q) <= LEAF_AT_GAP_TOLERANCE_PX);
  if (!hinged(e.p) && !hinged(p)) {
    const stroke = strokeAt(e.p, e.out, walls, e.wall) ?? strokeAt(p, e.out, walls, e.wall);
    if (!stroke) return undefined;
    promoted.push(stroke);
  }
  const host = nearestWall(p, walls, e.wall);
  return host ? { wall: host, p, out: [-e.out[0], -e.out[1]], free: false } : undefined;
}

function facing(e1: FreeEnd, e2: FreeEnd): boolean {
  // Skeleton ends skew short pieces by a pixel: widen the angle tolerance for them (D-062).
  const shortest = Math.min(segLength(e1.wall), segLength(e2.wall));
  const maxAngle = Math.max(GAP_MAX_ANGLE_DEG * DEG, 2 * Math.atan2(1.5, shortest));
  if (angleDiff(segAngle(e1.wall), segAngle(e2.wall)) > maxAngle) return false;
  // Short pieces next to thick corners are skewed by the skeleton: allow half a wall width more.
  const tol = Math.max(GAP_MAX_OFFSET_PX, Math.max(e1.wall.thickness, e2.wall.thickness) / 2 + 1);
  // A stub of a few pixels has an unreliable direction: test offsets against the longer wall only.
  const stub = shortest < SKEW_STUB_PX;
  const e1Short = segLength(e1.wall) <= segLength(e2.wall);
  if (!(stub && e1Short) && lineDistance(e2.p, e1.wall) > tol) return false;
  if (!(stub && !e1Short) && lineDistance(e1.p, e2.wall) > tol) return false;
  const v = unit(sub(e2.p, e1.p));
  return v[0] * e1.out[0] + v[1] * e1.out[1] > 0.9 && -(v[0] * e2.out[0] + v[1] * e2.out[1]) > 0.9;
}

/** Share of ink pixels on the line between two points, ignoring 3 px at each end. */
function inkShare(ink: Mask, a: Vec2, b: Vec2): number {
  const len = dist(a, b);
  let hits = 0;
  let n = 0;
  for (let t = 3; t <= len - 3; t += 1) {
    const x = Math.floor(a[0] + ((b[0] - a[0]) * t) / len);
    const y = Math.floor(a[1] + ((b[1] - a[1]) * t) / len);
    n += 1;
    if (ink.data[y * ink.width + x]) hits += 1;
  }
  return n === 0 ? 0 : hits / n;
}

function attachedLeaves(
  p: Vec2,
  leaves: readonly LeafCandidate[],
  used: ReadonlySet<LeafCandidate>,
): LeafCandidate[] {
  return leaves.filter((l) => !used.has(l) && dist(l.a, p) <= LEAF_AT_GAP_TOLERANCE_PX);
}

/** Single, double or opening (S6 step 3) with a confidence (step 5). */
function classifyGap(
  e1: FreeEnd,
  e2: FreeEnd,
  leaves: readonly LeafCandidate[],
  used: Set<LeafCandidate>,
): DoorFound {
  const width = dist(e1.p, e2.p);
  // Swing side is relative to the wall direction normalized to [0, π) (doc 03 DoorSpec), not to the
  // pairing order of the gap ends.
  const angle = segAngle({ a: e1.p, b: e2.p });
  const dir: Vec2 = [Math.cos(angle), Math.sin(angle)];
  const base = {
    center: [(e1.p[0] + e2.p[0]) / 2, (e1.p[1] + e2.p[1]) / 2] as Vec2,
    gap: [e1.p, e2.p] as const,
    widthPx: width,
    wallAngleRad: angle,
    hosts: [e1.wall, e2.wall],
  };
  const collinearity =
    1 - angleDiff(segAngle(e1.wall), segAngle(e2.wall)) / (GAP_MAX_ANGLE_DEG * DEG);
  const l1 = attachedLeaves(e1.p, leaves, used).map((l) => anchored(l, e1.p));
  const l2 = attachedLeaves(e2.p, leaves, used).map((l) => anchored(l, e2.p));
  const double = pickDouble(l1, l2, width, dir);
  if (double) {
    for (const l of double) used.add(l.source);
    const side = swingSide(dir, double[0]);
    return {
      ...base,
      kind: "double",
      swingSide: side,
      leafLengthPx: (segLength(double[0]) + segLength(double[1])) / 2,
      confidence: confidence([collinearity, angleScore(double[0], dir), 1], double),
    };
  }
  const single = [...l1, ...l2].find((l) => {
    const r = segLength(l) / width;
    return r >= 0.7 && r <= 1.3;
  });
  if (single) {
    used.add(single.source);
    const ratio = segLength(single) / width;
    return {
      ...base,
      kind: "single",
      swingSide: swingSide(dir, single),
      hinge: single.a,
      leafLengthPx: segLength(single),
      confidence: confidence(
        [collinearity, angleScore(single, dir), 1 - Math.abs(1 - ratio)],
        [single],
      ),
    };
  }
  return { ...base, kind: "opening", swingSide: 0, confidence: OPENING_CONFIDENCE };
}

/** A leaf measured from the gap end it is attached to (its hinge), keeping the original. */
interface AnchoredLeaf extends LeafCandidate {
  readonly source: LeafCandidate;
}

/**
 * Re-anchors a leaf at the gap end: anti-aliasing (WebP) can shorten the stroke near the hinge,
 * so the leaf length is measured from the gap end to the tip.
 */
function anchored(l: LeafCandidate, gapEnd: Vec2): AnchoredLeaf {
  return { ...l, a: gapEnd, source: l };
}

function pickDouble(
  l1: readonly AnchoredLeaf[],
  l2: readonly AnchoredLeaf[],
  width: number,
  dir: Vec2,
): [AnchoredLeaf, AnchoredLeaf] | undefined {
  const half = (l: AnchoredLeaf): boolean => {
    const r = segLength(l) / width;
    return r >= 0.35 && r <= 0.65;
  };
  for (const a of l1.filter(half)) {
    for (const b of l2.filter(half)) {
      if (swingSide(dir, a) === swingSide(dir, b)) return [a, b];
    }
  }
  return undefined;
}

/** Side of the wall the leaf opens to: sign of cross(gap direction, tip − hinge). */
function swingSide(dir: Vec2, leaf: LeafCandidate): 1 | -1 {
  const v = sub(leaf.b, leaf.a);
  return dir[0] * v[1] - dir[1] * v[0] >= 0 ? 1 : -1;
}

function angleScore(leaf: LeafCandidate, dir: Vec2): number {
  const a = angleDiff(segAngle(leaf), segAngle({ a: [0, 0], b: dir }));
  return Math.max(0, 1 - Math.abs(a - Math.PI / 4) / (Math.PI / 4));
}

function confidence(parts: readonly number[], leaves: readonly LeafCandidate[]): number {
  const mean = parts.reduce((s, v) => s + Math.max(0, Math.min(1, v)), 0) / parts.length;
  return leaves.some((l) => l.masked) ? mean * MASKED_PENALTY : mean;
}

/**
 * A door hidden under a restricted outline: the gap starts at the leaf's hinge and runs along the
 * outline edge toward the leaf tip, one leaf length long. The edge is split around the gap.
 */
function cutRestricted(
  walls: readonly WallSeg[],
  leaf: LeafCandidate,
  config: ImporterConfig,
): { walls: WallSeg[]; door: DoorFound } | undefined {
  const edge = walls.find(
    (w) => w.restricted && segDistance(leaf.a, w) <= config.leafAttachTolPx + w.thickness / 2,
  );
  if (!edge) return undefined;
  // The crimson stroke hides the leaf near its hinge: extend the leaf to the outline's centerline.
  const hinge = lineIntersection(leaf, edge) ?? leaf.a;
  const len = segLength(edge);
  const t0 = project(hinge, edge);
  const tipT = project(leaf.b, edge);
  const width = dist(hinge, leaf.b);
  const t1 = tipT >= t0 ? t0 + width / len : t0 - width / len;
  const lo = Math.max(0, Math.min(t0, t1));
  const hi = Math.min(1, Math.max(t0, t1));
  const at = (t: number): Vec2 => [
    edge.a[0] + (edge.b[0] - edge.a[0]) * t,
    edge.a[1] + (edge.b[1] - edge.a[1]) * t,
  ];
  const pieces: WallSeg[] = [];
  if (lo * len >= config.minWallLenPx) pieces.push({ ...edge, b: at(lo) });
  if ((1 - hi) * len >= config.minWallLenPx) pieces.push({ ...edge, a: at(hi) });
  const g0 = at(lo);
  const g1 = at(hi);
  const angle = segAngle(edge);
  const dir: Vec2 = [Math.cos(angle), Math.sin(angle)];
  return {
    walls: [...walls.filter((w) => w !== edge), ...pieces],
    door: {
      kind: "single",
      center: [(g0[0] + g1[0]) / 2, (g0[1] + g1[1]) / 2],
      gap: [g0, g1],
      widthPx: dist(g0, g1),
      wallAngleRad: angle,
      swingSide: swingSide(dir, leaf),
      hinge,
      leafLengthPx: width,
      hosts: pieces,
      confidence: confidence([1, angleScore(leaf, dir), 0.8], [leaf]),
    },
  };
}

/** Intersection of the infinite lines through two segments, or undefined when parallel. */
function lineIntersection(s: { a: Vec2; b: Vec2 }, t: { a: Vec2; b: Vec2 }): Vec2 | undefined {
  const r = sub(s.b, s.a);
  const q = sub(t.b, t.a);
  const den = r[0] * q[1] - r[1] * q[0];
  if (Math.abs(den) < 1e-9) return undefined;
  const w = sub(t.a, s.a);
  const k = (w[0] * q[1] - w[1] * q[0]) / den;
  return [s.a[0] + r[0] * k, s.a[1] + r[1] * k];
}
