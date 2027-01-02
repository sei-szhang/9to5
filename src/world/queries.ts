import { type Vec2 } from "../core";
import type { FloorModel, RoomInfo } from "./floor-model";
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
