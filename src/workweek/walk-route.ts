import { pixelToPlan, type BuildingSpec, type Vec2 } from "../core";
import type { ColleagueWalk, WalkRoom } from "./types";

/**
 * How a walker changes floors (SCR-450): which stairs or elevator to take, worked out from the
 * building alone, so floors that are not loaded yet can be planned too.
 */

export interface SpaceRef {
  readonly floorId: string;
  readonly spaceId: string;
}

/** A walk room with its floor; a plain space id is on the colleague's home floor. */
export const walkRoom = (room: WalkRoom, homeFloorId: string): SpaceRef =>
  typeof room === "string" ? { floorId: homeFloorId, spaceId: room } : room;

/** Every room of a walk with its floor. */
export const walkRooms = (walk: ColleagueWalk, homeFloorId: string): SpaceRef[] =>
  walk.where.rooms.map((r) => walkRoom(r, homeFloorId));

/** One ride: take this connector to that floor. */
export interface Hop {
  readonly connectorId: string;
  readonly floorId: string;
}

/** Rides needed from every floor to reach `toFloorId` (floors that cannot are left out). */
function ridesTo(spec: BuildingSpec, toFloorId: string): Map<string, number> {
  const rides = new Map([[toFloorId, 0]]);
  for (let frontier = [toFloorId], n = 1; frontier.length > 0; n += 1) {
    const next: string[] = [];
    for (const c of spec.connectors) {
      if (!c.stops.some((s) => frontier.includes(s.floorId))) continue;
      for (const s of c.stops) {
        if (rides.has(s.floorId)) continue;
        rides.set(s.floorId, n);
        next.push(s.floorId);
      }
    }
    frontier = next;
  }
  return rides;
}

/** True when stairs or elevators lead from one floor to the other. */
export const floorsLinked = (spec: BuildingSpec, fromFloorId: string, toFloorId: string): boolean =>
  ridesTo(spec, toFloorId).has(fromFloorId);

/** True when riding this connector from `fromFloorId` can get you to `toFloorId`. */
export function leadsTo(
  spec: BuildingSpec,
  connectorId: string,
  fromFloorId: string,
  toFloorId: string,
): boolean {
  const stops = spec.connectors.find((c) => c.id === connectorId)?.stops ?? [];
  return stops.some((s) => s.floorId !== fromFloorId && floorsLinked(spec, s.floorId, toFloorId));
}

/** A connector's stop on a floor, in plan meters of a game-scale building. */
function stopAt(spec: BuildingSpec, connectorId: string, floorId: string): Vec2 | undefined {
  const floor = spec.floors.find((f) => f.id === floorId);
  const stop = spec.connectors
    .find((c) => c.id === connectorId)
    ?.stops.find((s) => s.floorId === floorId);
  return floor && stop ? pixelToPlan(floor.transform, stop.position) : undefined;
}

/** The middle of a room of a game-scale building, in plan meters. */
export function roomMiddle(spec: BuildingSpec, ref: SpaceRef): Vec2 | undefined {
  const floor = spec.floors.find((f) => f.id === ref.floorId);
  const polygon = floor?.rooms.find((r) => r.id === ref.spaceId)?.polygon;
  if (!floor || !polygon || polygon.length === 0) return undefined;
  const points = polygon.map((p) => pixelToPlan(floor.transform, p));
  const mean = (axis: 0 | 1): number => points.reduce((a, p) => a + p[axis], 0) / points.length;
  return [mean(0), mean(1)];
}

/**
 * The next ride from `fromFloorId` toward `target`, in a game-scale building: fewest rides first,
 * then the connector on the shortest way (`walkTo` it, plus from where it lets off to the target).
 * `walkTo` returns undefined for a connector that cannot be walked to.
 */
export function nextHop(
  spec: BuildingSpec,
  fromFloorId: string,
  target: SpaceRef,
  walkTo: (connectorId: string) => number | undefined,
): Hop | undefined {
  const rides = ridesTo(spec, target.floorId);
  const left = rides.get(fromFloorId);
  if (left === undefined || left === 0) return undefined;
  const goal = roomMiddle(spec, target);
  let best: { hop: Hop; cost: number } | undefined;
  for (const c of spec.connectors) {
    if (!c.stops.some((s) => s.floorId === fromFloorId)) continue;
    const first = walkTo(c.id);
    if (first === undefined) continue;
    for (const s of c.stops) {
      if (rides.get(s.floorId) !== left - 1) continue;
      const out = stopAt(spec, c.id, s.floorId);
      const rest =
        s.floorId === target.floorId && out && goal
          ? Math.hypot(goal[0] - out[0], goal[1] - out[1])
          : 0;
      const cost = first + rest;
      if (!best || cost < best.cost)
        best = { hop: { connectorId: c.id, floorId: s.floorId }, cost };
    }
  }
  return best?.hop;
}
