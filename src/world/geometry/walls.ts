/** Wall pieces along room edges, with door openings cut out. */
import {
  type Vec2,
  type FloorSpec,
  distance,
  distanceToSegment,
  polygonContains,
} from "../../core";
import type { PlanMesh, PlanDoor, WallPiece } from "./types";
import { triangulate } from "../triangulate";
import type { WorldConfig } from "../config";
import { lengthToPlan, toPlan } from "../plan";

/** Triangulates a plan polygon. */
export function planMesh(polygon: readonly Vec2[]): PlanMesh {
  const positions = new Float32Array(polygon.length * 2);
  polygon.forEach((p, i) => {
    positions[i * 2] = p[0];
    positions[i * 2 + 1] = p[1];
  });
  return { positions, indices: Uint32Array.from(triangulate(polygon)) };
}

/** How thick the wall along a room edge is. */
export function wallThickness(
  floor: FloorSpec,
  thicknessPx: number,
  exterior: boolean,
  c: WorldConfig,
): number {
  const own = Math.max(lengthToPlan(floor, thicknessPx), c.minWallM);
  const t = exterior ? Math.max(own, c.minWallM * c.exteriorThicknessFactor) : own;
  return Math.min(t, c.maxWallM);
}

/** Splits every wall at the gaps of the doors it hosts (doc 07 §2). */
export function wallPieces(
  floor: FloorSpec,
  doors: readonly PlanDoor[],
  config: WorldConfig,
  rooms: readonly { id: string; polygon: readonly Vec2[] }[] = [],
): WallPiece[] {
  const pieces: WallPiece[] = [];
  for (const wall of floor.walls) {
    const a = toPlan(floor, wall.a);
    const b = toPlan(floor, wall.b);
    const len = distance(a, b);
    if (len < 1e-6) continue;
    const u: Vec2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const thickness = wallThickness(floor, wall.thicknessPx, wall.kind === "exterior", config);
    const cuts = doors
      .filter(
        (d) => d.hostWallIds.includes(wall.id) || distanceToSegment(d.center, a, b) < thickness,
      )
      .map((d) => {
        const t = (d.center[0] - a[0]) * u[0] + (d.center[1] - a[1]) * u[1];
        return [t - d.width / 2, t + d.width / 2] as const;
      })
      .sort((p, q) => p[0] - q[0]);
    let start = 0;
    for (const [lo, hi] of [...cuts, [len, len] as const]) {
      const end = Math.min(lo, len);
      if (end - start > 0.01) {
        const pa: Vec2 = [a[0] + u[0] * start, a[1] + u[1] * start];
        const pb: Vec2 = [a[0] + u[0] * end, a[1] + u[1] * end];
        pieces.push({
          a: pa,
          b: pb,
          sides: faceRooms(pa, pb, u, thickness, rooms),
          thickness,
          height: floor.wallHeightM,
          exterior: wall.kind === "exterior",
          extendA: start <= 1e-9,
          extendB: end >= len - 1e-9,
        });
      }
      start = Math.max(start, hi);
    }
  }
  return pieces;
}

/** Rooms just off each face of a wall piece: left of a → b first (see `WallPiece.sides`). */
function faceRooms(
  a: Vec2,
  b: Vec2,
  u: Vec2,
  thickness: number,
  rooms: readonly { id: string; polygon: readonly Vec2[] }[],
): [string | undefined, string | undefined] {
  const mid: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const off = thickness / 2 + 0.15;
  const probe = (s: number): string | undefined => {
    const p: Vec2 = [mid[0] - u[1] * off * s, mid[1] + u[0] * off * s];
    return rooms.find((r) => polygonContains(r.polygon, p))?.id;
  };
  return [probe(1), probe(-1)];
}
