import { type Vec2 } from "../core";
import type { FloorModel, RoomInfo } from "./floor-model";
import { roomLine, type DynamicDoor } from "./geometry";
import { Navigator } from "./navigator";

/** The room under a plan point, or undefined (FR-EXT-04). */
export function roomAt(model: FloorModel, p: Vec2): RoomInfo | undefined {
  const c = model.grid.cellOf(p);
  const i = model.grid.index(c.x, c.y);
  if (i < 0) return undefined;
  const n = model.roomIndex[i] ?? 0;
  return n > 0 ? model.rooms[n - 1] : undefined;
}

/**
 * Whether `p` is in the room `roomId`: something there can be used from `p` only then, never
 * through a wall (SCR-2490). A thing that stands in no room is not held back.
 */
export function inRoom(model: FloorModel, p: Vec2, roomId: string | undefined): boolean {
  return roomId === undefined || roomAt(model, p)?.id === roomId;
}

/** Walking distance between two points on the floor, or undefined when unreachable. */
export function pathDistance(
  model: FloorModel,
  a: Vec2,
  b: Vec2,
  radius?: number,
): number | undefined {
  const path = new Navigator(model, radius).find(a, b);
  return path.ok ? path.value.lengthM : undefined;
}

/**
 * The name of the room on the other side of a door from `from` (SCR-2590), as a player trying the
 * door would call where it leads; undefined when no room is there.
 */
export function beyondDoor(model: FloorModel, d: DynamicDoor, from: Vec2): string | undefined {
  const { center: c, normal: n } = d.door;
  const side = (from[0] - c[0]) * n[0] + (from[1] - c[1]) * n[1] < 0 ? 1 : -1;
  const room = roomAt(model, [c[0] + n[0] * side * 0.5, c[1] + n[1] * side * 0.5]);
  return room && roomLine(room.label, room.name);
}
