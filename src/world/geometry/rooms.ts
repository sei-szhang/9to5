/** How rooms are read from a floor plan: which are enclosed, what they look like and which side is which. */
import { type RoomType, type Vec2, distanceToSegment, polygonContains } from "../../core";
import type { PlanDoor, WallPiece, FloorMaterial } from "./types";

/** Room types that can be open areas, whose contents then always show (SCR-031, SCR-890). */
const OPEN_TYPES: ReadonlySet<RoomType> = new Set(["corridor", "lobby", "open-work"]);

/** An open side at least this long keeps an open area's contents in view. */
const OPEN_SIDE_M = 0.75;

const EDGE_STEP_M = 0.25;

/**
 * Whether a room's contents hide while its doors are shut. A corridor's never do. A lobby or open
 * work area is open only where part of its outline has neither a wall nor a door, such as an open
 * passage; with walls and doors all around it hides like any other room.
 */
export function isEnclosed(
  type: RoomType,
  polygon: readonly Vec2[],
  doors: readonly PlanDoor[],
  walls: readonly WallPiece[],
): boolean {
  if (type === "corridor") return false;
  if (!OPEN_TYPES.has(type)) return true;
  const near = (p: Vec2, d: PlanDoor, slack: number): boolean =>
    Math.hypot(p[0] - d.center[0], p[1] - d.center[1]) <= d.width / 2 + slack;
  const passages = doors.filter((d) => d.kind === "opening");
  const shut = (p: Vec2): boolean =>
    !passages.some((d) => near(p, d, 0)) &&
    (walls.some((w) => distanceToSegment(p, w.a, w.b) <= w.thickness / 2 + 0.3) ||
      doors.some((d) => near(p, d, 0.3)));
  let open = 0;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length] ?? a;
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / EDGE_STEP_M);
    for (let s = 0; s < steps; s += 1) {
      const t = (s + 0.5) / steps;
      if (!shut([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])) open += EDGE_STEP_M;
    }
  });
  return open < OPEN_SIDE_M;
}

/** How far into a room a window door lets one see, and how much wider than the door that gets. */
const VIEW_DEPTH_M = 3.5;

const VIEW_SPREAD_M = 1;

/**
 * The part of a room seen through each of its window doors: a wedge widening from the door. It is
 * made shallower until it fits inside the room.
 */
export function windowViews(room: readonly Vec2[], doors: readonly PlanDoor[]): Vec2[][] {
  return doors
    .filter((d) => d.glazed)
    .flatMap((d) => {
      for (const s of [1, -1]) {
        const at = (along: number, into: number): Vec2 => [
          d.center[0] + d.dir[0] * along + d.normal[0] * s * into,
          d.center[1] + d.dir[1] * along + d.normal[1] * s * into,
        ];
        if (!polygonContains(room, at(0, 0.5))) continue;
        for (let k = 1; k > 0.2; k -= 0.1) {
          const near = d.width / 2 - 0.05;
          const far = d.width / 2 + VIEW_SPREAD_M * k;
          const depth = VIEW_DEPTH_M * k;
          const wedge = [at(-near, 0.1), at(near, 0.1), at(far, depth), at(-far, depth)];
          if (wedge.every((p) => polygonContains(room, p))) return [wedge];
        }
      }
      return [];
    });
}

/** Rooms 0.5 m to either side of a door. */
export function sideRooms(
  d: PlanDoor,
  rooms: readonly { id: string; polygon: readonly Vec2[] }[],
): string[] {
  return [1, -1].flatMap((s) => {
    const probe: Vec2 = [d.center[0] + d.normal[0] * s * 0.5, d.center[1] + d.normal[1] * s * 0.5];
    const room = rooms.find((r) => polygonContains(r.polygon, probe));
    return room ? [room.id] : [];
  });
}

/** The floor material of each room type. */
export const MATERIAL_BY_TYPE: Partial<Record<RoomType, FloorMaterial>> = {
  office: "office",
  "open-work": "office",
  hoteling: "office",
  conference: "conference",
  kitchen: "kitchen",
  break: "kitchen",
  restroom: "restroom",
};

/** Id suffix of the session-only computer station POI (issue #40). */
export const STATION_POI_SUFFIX = "-poi-station";

/** Whether a POI is the player's computer station. */
export function isStationPoi(id: string): boolean {
  return id.endsWith(STATION_POI_SUFFIX);
}
