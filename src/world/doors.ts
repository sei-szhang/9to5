import { polygonContains, type FloorSpec, type Vec2 } from "../core";
import { directionToPlan, lengthToPlan, toPlan } from "./plan";

/** A door or opening in plan meters, for info menus (issue #11). */
export interface DoorInfo {
  readonly id: string;
  readonly kind: "single" | "double" | "opening";
  readonly position: Vec2;
  readonly widthM: number;
  readonly leadsOutside: boolean;
  /** Rooms on either side, 0.5 m from the door (one id when the other side is outside). */
  readonly roomIds: readonly string[];
}

/** Door infos of a floor; `rooms` are in plan meters. */
export function doorInfos(
  floor: FloorSpec,
  rooms: readonly { readonly id: string; readonly polygon: readonly Vec2[] }[],
): DoorInfo[] {
  return floor.doors.map((door) => {
    const center = toPlan(floor, door.center);
    const dir = directionToPlan(floor, door.wallAngleRad);
    const roomIds = [1, -1].flatMap((s) => {
      const probe: Vec2 = [center[0] - dir[1] * s * 0.5, center[1] + dir[0] * s * 0.5];
      const room = rooms.find((r) => polygonContains(r.polygon, probe));
      return room ? [room.id] : [];
    });
    return {
      id: door.id,
      kind: door.kind,
      position: center,
      widthM: lengthToPlan(floor, door.widthPx),
      leadsOutside: door.leadsOutside,
      roomIds,
    };
  });
}
