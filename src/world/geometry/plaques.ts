/** Room plaques beside doors and at open rooms (SCR-2580). */
import { PLAQUE_SIZE_M, type PlanDoor, type WallPiece, type GeometryDescription } from "./types";
import {
  type Vec2,
  distanceToSegment,
  type FloorSpec,
  polygonCentroid,
  distance,
} from "../../core";
import { rotationFacing } from "./doors";
import { polygonToPlan } from "../plan";

/** Plaque size on the wall (matches the rendered plaque) and its clearance from ends and joints. */
const PLAQUE_HALF_M = PLAQUE_SIZE_M.width / 2;

const PLAQUE_CLEAR_M = 0.08;

/**
 * Where a plaque centered `t` along the door line (from the door center) fits entirely on one
 * flat wall piece (SCR-031): the piece is collinear with the door, the plaque keeps clear of the
 * piece's ends (door gaps and corners) and of any wall joining its face on the `out` side.
 */
function plaqueFits(
  door: PlanDoor,
  t: number,
  out: Vec2,
  walls: readonly WallPiece[],
): WallPiece | undefined {
  const at = (s: number): Vec2 => [
    door.center[0] + door.dir[0] * s,
    door.center[1] + door.dir[1] * s,
  ];
  const host = walls.find((w) => {
    const along = (p: Vec2) =>
      (p[0] - door.center[0]) * door.dir[0] + (p[1] - door.center[1]) * door.dir[1];
    const off = (p: Vec2) =>
      Math.abs((p[0] - door.center[0]) * door.normal[0] + (p[1] - door.center[1]) * door.normal[1]);
    if (off(w.a) > 0.05 || off(w.b) > 0.05) return false;
    const lo = Math.min(along(w.a), along(w.b)) + w.thickness / 2 + PLAQUE_CLEAR_M;
    const hi = Math.max(along(w.a), along(w.b)) - w.thickness / 2 - PLAQUE_CLEAR_M;
    return t - PLAQUE_HALF_M >= lo && t + PLAQUE_HALF_M <= hi;
  });
  if (!host) return undefined;
  const face = host.thickness / 2 + 0.05;
  for (
    let s = t - PLAQUE_HALF_M - PLAQUE_CLEAR_M;
    s <= t + PLAQUE_HALF_M + PLAQUE_CLEAR_M;
    s += 0.05
  ) {
    const p = at(s);
    const q: Vec2 = [p[0] + out[0] * face, p[1] + out[1] * face];
    if (walls.some((w) => w !== host && distanceToSegment(q, w.a, w.b) < w.thickness / 2 + 0.01))
      return undefined;
  }
  return host;
}

/**
 * One plaque for a door into a room: outside the room, on the nearest stretch beside the door
 * where it fits on a single flat wall piece, clear of doors, gaps and corners (SCR-031).
 * Undefined when no wall beside the door has room for it.
 */
function doorPlaque(
  room: FloorSpec["rooms"][number],
  centroid: Vec2,
  door: PlanDoor,
  walls: readonly WallPiece[],
): GeometryDescription["plaques"][number] | undefined {
  const toRoom =
    (centroid[0] - door.center[0]) * door.normal[0] +
    (centroid[1] - door.center[1]) * door.normal[1];
  const out_: Vec2 = toRoom > 0 ? [-door.normal[0], -door.normal[1]] : door.normal;
  for (let d = door.width / 2 + PLAQUE_HALF_M + PLAQUE_CLEAR_M; d <= 4; d += 0.05)
    for (const side of [1, -1]) {
      const t = d * side;
      const host = plaqueFits(door, t, out_, walls);
      if (!host) continue;
      const half = host.thickness / 2;
      return {
        text: room.label ?? "",
        subtext: room.name,
        position: [
          door.center[0] + door.dir[0] * t + out_[0] * (half + 0.02),
          1.55,
          door.center[1] + door.dir[1] * t + out_[1] * (half + 0.02),
        ],
        rotationY: rotationFacing(out_),
      };
    }
  return undefined;
}

/**
 * Room plaques beside every door into each labeled room (issue #2 feedback 7), outside the room,
 * each on one flat wall piece (SCR-031).
 */
export function plaques(
  floor: FloorSpec,
  doors: readonly PlanDoor[],
  walls: readonly WallPiece[],
): GeometryDescription["plaques"] {
  return floor.rooms.flatMap((room) => {
    // A corridor has no sign.
    if (!room.label || room.type === "corridor") return [];
    const polygon = polygonToPlan(floor, room.polygon);
    const centroid = polygonCentroid(polygon);
    const byDoor = doors
      .filter((d) => edgeDistance(polygon, d.center) < 0.5)
      .flatMap((d) => {
        const plaque = doorPlaque(room, centroid, d, walls);
        return plaque ? [plaque] : [];
      });
    if (byDoor.length > 0) return byDoor;
    // No door (an alcove or open bay): label the nearest flat wall inside the room instead.
    const inside = alcovePlaque(room, polygon, centroid, walls);
    return inside ? [inside] : [];
  });
}

/**
 * Plaque for a room without a usable door (an alcove or opening): on the flat wall piece along the
 * room's edge that is nearest the room's center, facing into the room, clear of piece ends and
 * of walls joining its face.
 */
function alcovePlaque(
  room: FloorSpec["rooms"][number],
  polygon: readonly Vec2[],
  centroid: Vec2,
  walls: readonly WallPiece[],
): GeometryDescription["plaques"][number] | undefined {
  let best: { pos: Vec2; normal: Vec2; half: number; d: number } | undefined;
  for (const w of walls) {
    if (edgeDistance(polygon, w.a) > 0.2 || edgeDistance(polygon, w.b) > 0.2) continue;
    const len = distance(w.a, w.b);
    const dir: Vec2 = [(w.b[0] - w.a[0]) / len, (w.b[1] - w.a[1]) / len];
    let normal: Vec2 = [-dir[1], dir[0]];
    const mid: Vec2 = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
    if ((centroid[0] - mid[0]) * normal[0] + (centroid[1] - mid[1]) * normal[1] < 0)
      normal = [-normal[0], -normal[1]];
    const lo = w.thickness / 2 + PLAQUE_CLEAR_M + PLAQUE_HALF_M;
    const hi = len - lo;
    if (hi < lo) continue;
    const ideal = (centroid[0] - w.a[0]) * dir[0] + (centroid[1] - w.a[1]) * dir[1];
    const t0 = Math.min(Math.max(ideal, lo), hi);
    const face = w.thickness / 2 + 0.05;
    const fits = (t: number): boolean =>
      [-1, -0.5, 0, 0.5, 1].every((f) => {
        const s = t + f * (PLAQUE_HALF_M + PLAQUE_CLEAR_M);
        const q: Vec2 = [
          w.a[0] + dir[0] * s + normal[0] * face,
          w.a[1] + dir[1] * s + normal[1] * face,
        ];
        return !walls.some(
          (o) => o !== w && distanceToSegment(q, o.a, o.b) < o.thickness / 2 + 0.01,
        );
      });
    // Closest fitting spot to the room's center along this piece.
    for (let k = 0; k <= (hi - lo) / 0.05 + 1; k++) {
      const t = [t0 + k * 0.05, t0 - k * 0.05].find((c) => c >= lo && c <= hi && fits(c));
      if (t === undefined) continue;
      const pos: Vec2 = [w.a[0] + dir[0] * t, w.a[1] + dir[1] * t];
      const d = distance(pos, centroid);
      if (!best || d < best.d) best = { pos, normal, half: w.thickness / 2, d };
      break;
    }
  }
  if (!best) return undefined;
  return {
    text: room.label ?? "",
    subtext: room.name,
    position: [
      best.pos[0] + best.normal[0] * (best.half + 0.02),
      1.55,
      best.pos[1] + best.normal[1] * (best.half + 0.02),
    ],
    rotationY: rotationFacing(best.normal),
  };
}

function edgeDistance(polygon: readonly Vec2[], p: Vec2): number {
  let best = Infinity;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length] ?? a;
    best = Math.min(best, distanceToSegment(p, a, b));
  });
  return best;
}
