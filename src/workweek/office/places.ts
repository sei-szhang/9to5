/** Where a person appears: the start, a room's entrance and its center. */
import type { PlacedFurnishing } from "./types";
import { type SpawnPoint, type FloorModel, Navigator, toGameSpec } from "../../world";
import { type Vec2, polygonContains, type BuildingSpec, pixelToPlan } from "../../core";

/** The spawn beside a start computer, facing it. */
export function startSpawn(start: PlacedFurnishing): SpawnPoint {
  const at = start.approach ?? start.position;
  return {
    floorId: start.floorId,
    position: at,
    facing: Math.atan2(start.position[1] - at[1], start.position[0] - at[0]),
    source: "start-desk",
    startDeskIndex: undefined,
  };
}

/** A room binding of the setup: the room and the door used as its entrance. */
export interface RoomEntrance {
  readonly floorId: string;
  readonly spaceId: string;
  readonly entranceConnectionId: string;
}

/**
 * Where the player stands just outside a room's entrance door, facing it (meetings: the calendar
 * teleport and "put outside the door", round 3 items 27 and 28). `model` is the entrance floor's
 * model. Undefined when the door is unknown or nobody can stand near it outside the room.
 */
export function entranceSpot(model: FloorModel, entrance: RoomEntrance): SpawnPoint | undefined {
  if (model.floorId !== entrance.floorId) return undefined;
  const door = model.doors.find((d) => d.id === entrance.entranceConnectionId);
  if (!door) return undefined;
  const room = model.rooms.find((r) => r.id === entrance.spaceId);
  const nav = new Navigator(model);
  const c = door.position;
  const inside = room?.interiorPoint ?? c;
  // Prefer the side of the door away from the room's interior.
  const away: Vec2 = [c[0] - inside[0], c[1] - inside[1]];
  let best: { p: Vec2; score: number } | undefined;
  for (const r of [0.8, 1.1, 1.5]) {
    for (let k = 0; k < 16; k += 1) {
      const a = (k / 16) * Math.PI * 2;
      const p: Vec2 = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
      if (room && polygonContains(room.polygon, p)) continue;
      if (!nav.canStand(p)) continue;
      const score = (p[0] - c[0]) * away[0] + (p[1] - c[1]) * away[1];
      if (!best || score > best.score) best = { p, score };
    }
    if (best) break;
  }
  if (!best) return undefined;
  return {
    floorId: entrance.floorId,
    position: best.p,
    facing: Math.atan2(c[1] - best.p[1], c[0] - best.p[0]),
    source: "room",
    startDeskIndex: undefined,
  };
}

/** The middle of a room (average of its corners) in game meters, for a map symbol. */
export function roomCenter(spec: BuildingSpec, floorId: string, spaceId: string): Vec2 | undefined {
  const floor = toGameSpec(spec).floors.find((f) => f.id === floorId);
  const room = floor?.rooms.find((r) => r.id === spaceId);
  if (!floor || !room || room.polygon.length === 0) return undefined;
  let x = 0;
  let y = 0;
  for (const v of room.polygon) {
    const p = pixelToPlan(floor.transform, v);
    x += p[0];
    y += p[1];
  }
  return [x / room.polygon.length, y / room.polygon.length];
}
