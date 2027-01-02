/** Stairs: which way they go and their steps. */
import {
  type BuildingSpec,
  type FloorSpec,
  type Vec2,
  distance,
  closestPointOnSegment,
} from "../../core";
import { toPlan } from "../plan";
import type { WorldConfig } from "../config";
import type { BoxInstance, WallPiece } from "./types";

/** Which way a flight of stairs leads from a floor (D-106). */
export type StairKind = "up" | "down" | "both";

/**
 * How a stairwell connects from `level`, given the levels of all its stops: up when it only
 * reaches higher floors, down when it only reaches lower ones, both when it reaches both.
 * A stairwell that reaches nothing else counts as up.
 */
export function stairKind(level: number, stopLevels: readonly number[]): StairKind {
  const up = stopLevels.some((l) => l > level);
  const down = stopLevels.some((l) => l < level);
  return up && down ? "both" : down ? "down" : "up";
}

/** The stair kind of the stairs connector whose stop on `floor` is nearest `center` (plan m). */
export function stairKindAt(spec: BuildingSpec, floor: FloorSpec, center: Vec2): StairKind {
  let best: { kind: StairKind; d: number } | undefined;
  for (const c of spec.connectors) {
    if (c.kind !== "stairs") continue;
    const stop = c.stops.find((s) => s.floorId === floor.id);
    if (!stop) continue;
    const d = distance(toPlan(floor, stop.position), center);
    if (best && best.d <= d) continue;
    const levels = c.stops.map(
      (s) => spec.floors.find((f) => f.id === s.floorId)?.level ?? floor.level,
    );
    best = { kind: stairKind(floor.level, levels), d };
  }
  return best?.kind ?? "up";
}

/**
 * A stepped block rising away from the nearest stairs badge (the landing at the stairwell door).
 * The run lies along the axis in which the badge sits outside the block; without a badge outside
 * (hallway presets) it follows the long axis.
 */
export function stairSteps(
  floor: FloorSpec,
  min: Vec2,
  max: Vec2,
  config: WorldConfig,
  kind: StairKind,
): { up: BoxInstance[]; down: BoxInstance[] } {
  const center: Vec2 = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2];
  const { alongX, away } = stairRun(floor, min, max);
  const n = config.stairSteps;
  const length = alongX ? max[0] - min[0] : max[1] - min[1];
  const fullDepth = alongX ? max[1] - min[1] : max[0] - min[0];
  const maxHeight = 1.2;
  // Up: steps climb away from the landing. Down: they fall away from it. Both: two lanes side
  // by side, the up flight on the low side of the stairwell and the down flight on the other.
  const lanes: { dir: "up" | "down"; offset: number; depth: number }[] =
    kind === "both"
      ? [
          { dir: "up", offset: -fullDepth / 4, depth: fullDepth / 2 },
          { dir: "down", offset: fullDepth / 4, depth: fullDepth / 2 },
        ]
      : [{ dir: kind, offset: 0, depth: fullDepth }];
  const out = { up: [] as BoxInstance[], down: [] as BoxInstance[] };
  for (const lane of lanes) {
    for (let i = 0; i < n; i += 1) {
      // `i` counts steps away from the landing; `k` is the step's slot along the run.
      const t = ((away ? i : n - 1 - i) + 0.5) / n;
      const h = (lane.dir === "up" ? i + 1 : n - i) / n;
      const across = (alongX ? center[1] : center[0]) + lane.offset;
      out[lane.dir].push({
        position: alongX ? [min[0] + t * length, 0, across] : [across, 0, min[1] + t * length],
        size: alongX
          ? [length / n, h * maxHeight, lane.depth]
          : [lane.depth, h * maxHeight, length / n],
        rotationY: 0,
      });
    }
  }
  return out;
}

/**
 * The axis a stair block runs along and whether the landing is at its low end: the stairs badge
 * nearest the block lies outside it along the run; without one the long axis is used.
 */
function stairRun(floor: FloorSpec, min: Vec2, max: Vec2): { alongX: boolean; away: boolean } {
  const center: Vec2 = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2];
  const badges = floor.pois.filter((p) => p.kind === "stairs-up" || p.kind === "stairs-down");
  const nearest = badges
    .map((p) => toPlan(floor, p.position))
    .sort((p, q) => distance(p, center) - distance(q, center))[0];
  let alongX = max[0] - min[0] >= max[1] - min[1];
  if (nearest) {
    const outX = Math.max(min[0] - nearest[0], nearest[0] - max[0], 0);
    const outY = Math.max(min[1] - nearest[1], nearest[1] - max[1], 0);
    if (outX > outY) alongX = true;
    else if (outY > outX) alongX = false;
  }
  const away = nearest ? (alongX ? nearest[0] < center[0] : nearest[1] < center[1]) : true;
  return { alongX, away };
}

/** Unit normal from the nearest wall piece toward `p` (props stand with their back to it). */
export function awayFromNearestWall(p: Vec2, walls: readonly WallPiece[]): Vec2 {
  let best: Vec2 = [0, 1];
  let bestD = Infinity;
  for (const w of walls) {
    const q = closestPointOnSegment(p, w.a, w.b);
    const d = distance(p, q);
    if (d < bestD && d > 1e-6) {
      bestD = d;
      best = [(p[0] - q[0]) / d, (p[1] - q[1]) / d];
    }
  }
  return best;
}
