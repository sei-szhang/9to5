import type { ImporterConfig, Vec2 } from "../../core";
import { createMask, drawLine } from "../lib/mask";
import { segLength } from "../lib/segments";
import type { Mask, StageContext } from "../types";
import type { DoorFound } from "./s06-doors";
import type { WallSeg } from "./s05-walls";

/** Output of S8. */
export interface OccupancyOutput {
  /** Wall cells with doors closed (1 = blocked). */
  readonly blocked: Mask;
  /** Cells connected to the image border through free cells. */
  readonly outside: Mask;
  /** `leadsOutside` per door, in input order. */
  readonly leadsOutside: boolean[];
  /** `exterior` per wall, in input order (S8 step 7 or thick). */
  readonly exterior: boolean[];
  readonly leaking: boolean;
}

const MIN_WALL_PX = 2;
const EXTERIOR_MIN_SHARE = 0.5;

/** S8 — occupancy at image resolution, outside region and leak check (doc 05 S8). */
export function occupancy(
  width: number,
  height: number,
  walls: readonly WallSeg[],
  doors: readonly DoorFound[],
  config: ImporterConfig,
  ctx: StageContext,
): OccupancyOutput {
  const blocked = createMask(width, height);
  for (const w of walls) drawLine(blocked, w.a, w.b, Math.max(w.thickness, MIN_WALL_PX));
  for (const [a, b] of cornerBridges(walls)) drawLine(blocked, a, b, MIN_WALL_PX);
  // A door drawn narrower than its wall gap would leave a slit that merges the rooms on both
  // sides (issue #2 real plan): close each door from jamb to jamb.
  const closes = doors.map((d) => toJambs(blocked, d));
  closes.forEach(([a, b], i) => {
    const d = doors[i];
    if (d) drawLine(blocked, a, b, closingWidth(d));
  });
  const outside = floodOutside(blocked);
  const leaking = checkLeak(blocked, outside, walls, config, ctx);
  const leadsOutside = doors.map((d, i) => {
    const [a, b] = closes[i] ?? d.gap;
    return lineTouches(outside, a, b, closingWidth(d) / 2 + 1.5);
  });
  const exterior = walls.map(
    (w) =>
      w.thickness >= config.exteriorMinThicknessPx ||
      outsideShare(outside, w) >= EXTERIOR_MIN_SHARE,
  );
  ctx.debugLayer("outside", outside);
  return { blocked, outside, leadsOutside, exterior, leaking };
}

const CORNER_BRIDGE_PX = 7;

function closestOnSeg(p: Vec2, w: WallSeg): Vec2 {
  const dx = w.b[0] - w.a[0];
  const dy = w.b[1] - w.a[1];
  const l2 = dx * dx + dy * dy;
  const t =
    l2 > 0 ? Math.max(0, Math.min(1, ((p[0] - w.a[0]) * dx + (p[1] - w.a[1]) * dy) / l2)) : 0;
  return [w.a[0] + t * dx, w.a[1] + t * dy];
}

/**
 * Skeleton breaks at sharp corners leave a few pixels between wall ends that the ink joins; bridge
 * them (shorter than any door gap) so rooms do not leak (D-062).
 */
function cornerBridges(walls: readonly WallSeg[]): [Vec2, Vec2][] {
  const out: [Vec2, Vec2][] = [];
  for (const w of walls) {
    for (const p of [w.a, w.b]) {
      for (const o of walls) {
        if (o === w) continue;
        const q = closestOnSeg(p, o);
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (d > 0.5 && d < CORNER_BRIDGE_PX) out.push([p, q]);
      }
    }
  }
  return out;
}

/**
 * The door's gap line extended at each end, along the wall, to the first blocked cell within half a
 * door width (the jamb); an end with no wall that close is kept.
 */
function toJambs(blocked: Mask, d: DoorFound): [Vec2, Vec2] {
  const [a, b] = d.gap;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len === 0) return [a, b];
  const u: Vec2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const reach = (p: Vec2, s: 1 | -1): Vec2 => {
    for (let t = 1; t <= Math.max(len, d.widthPx) / 2; t += 1) {
      const x = Math.round(p[0] + s * u[0] * t);
      const y = Math.round(p[1] + s * u[1] * t);
      if (x < 0 || y < 0 || x >= blocked.width || y >= blocked.height) break;
      if (blocked.data[y * blocked.width + x]) return [p[0] + s * u[0] * t, p[1] + s * u[1] * t];
    }
    return p;
  };
  return [reach(a, -1), reach(b, 1)];
}

function closingWidth(d: DoorFound): number {
  const t = d.hosts.length > 0 ? Math.min(...d.hosts.map((h) => h.thickness)) : MIN_WALL_PX;
  return Math.max(MIN_WALL_PX, t);
}

/** 4-connected flood fill from every border cell across free cells (S8 step 4). */
export function floodOutside(blocked: Mask): Mask {
  const { width: w, height: h } = blocked;
  const out = createMask(w, h);
  const stack: number[] = [];
  const push = (i: number): void => {
    if (!blocked.data[i] && !out.data[i]) {
      out.data[i] = 1;
      stack.push(i);
    }
  };
  for (let x = 0; x < w; x += 1) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y += 1) {
    push(y * w);
    push(y * w + w - 1);
  }
  while (stack.length > 0) {
    const i = stack.pop() ?? 0;
    const x = i % w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w);
    if (i < (h - 1) * w) push(i + w);
  }
  return out;
}

function checkLeak(
  blocked: Mask,
  outside: Mask,
  walls: readonly WallSeg[],
  config: ImporterConfig,
  ctx: StageContext,
): boolean {
  if (walls.length === 0) return false;
  const xs = walls.flatMap((w) => [w.a[0], w.b[0]]);
  const ys = walls.flatMap((w) => [w.a[1], w.b[1]]);
  const x0 = Math.max(0, Math.floor(Math.min(...xs)));
  const x1 = Math.min(blocked.width - 1, Math.ceil(Math.max(...xs)));
  const y0 = Math.max(0, Math.floor(Math.min(...ys)));
  const y1 = Math.min(blocked.height - 1, Math.ceil(Math.max(...ys)));
  let inside = 0;
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const i = y * blocked.width + x;
      if (!blocked.data[i] && !outside.data[i]) inside += 1;
    }
  }
  const area = (x1 - x0 + 1) * (y1 - y0 + 1);
  if (inside >= config.leakMinInsideRatio * area) return false;
  ctx.warn("W002", "The outside region leaks into the building through an undetected gap.", [
    (x0 + x1) / 2,
    (y0 + y1) / 2,
  ]);
  return true;
}

/** True when any cell within `radius` of the segment is outside. */
function lineTouches(outside: Mask, a: Vec2, b: Vec2, radius: number): boolean {
  const probe = createMask(outside.width, outside.height);
  drawLine(probe, a, b, 2 * radius);
  for (let i = 0; i < probe.data.length; i += 1) if (probe.data[i] && outside.data[i]) return true;
  return false;
}

/** Share of samples along a wall with outside cells just beyond either face. */
function outsideShare(outside: Mask, w: WallSeg): number {
  const len = segLength(w);
  if (len === 0) return 0;
  const nx = -(w.b[1] - w.a[1]) / len;
  const ny = (w.b[0] - w.a[0]) / len;
  const off = Math.max(w.thickness, MIN_WALL_PX) / 2 + 1.5;
  let hits = 0;
  let n = 0;
  for (let t = 1; t < len; t += 2) {
    const px = w.a[0] + ((w.b[0] - w.a[0]) * t) / len;
    const py = w.a[1] + ((w.b[1] - w.a[1]) * t) / len;
    n += 1;
    for (const s of [1, -1]) {
      const x = Math.floor(px + s * nx * off);
      const y = Math.floor(py + s * ny * off);
      if (
        x >= 0 &&
        y >= 0 &&
        x < outside.width &&
        y < outside.height &&
        outside.data[y * outside.width + x]
      ) {
        hits += 1;
        break;
      }
    }
  }
  return n === 0 ? 0 : hits / n;
}
