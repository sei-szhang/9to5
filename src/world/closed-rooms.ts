import type { FloorSpec, Vec2 } from "../core";

/** How far a door's center may sit from a room's outline (the room is drawn inside its walls). */
const DOOR_REACH_M = 0.6;

function segDist(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

function nearOutline(polygon: readonly Vec2[], p: Vec2, maxPx: number): boolean {
  return polygon.some((a, i) => {
    const b = polygon[(i + 1) % polygon.length] ?? a;
    return segDist(p, a, b) <= maxPx;
  });
}

/**
 * A room with no door or opening on its outline cannot be entered: it becomes a solid block
 * (an obstacle of kind `other`, drawn and collided like a column) and is no longer a room
 * (issue #35, SCR-025). Pure; returns the floor unchanged when every room has a door.
 */
export function solidifyClosedRooms(floor: FloorSpec): FloorSpec {
  const reachPx = DOOR_REACH_M / floor.transform.metersPerPixel;
  const closed = floor.rooms.filter(
    (r) => !floor.doors.some((d) => nearOutline(r.polygon, d.center, reachPx)),
  );
  if (closed.length === 0) return floor;
  const ids = new Set(closed.map((r) => r.id));
  return {
    ...floor,
    rooms: floor.rooms.filter((r) => !ids.has(r.id)),
    obstacles: [
      ...floor.obstacles,
      ...closed.map((r) => ({
        id: `${r.id}-solid`,
        origin: r.origin,
        confidence: r.confidence,
        kind: "other" as const,
        polygon: r.polygon,
      })),
    ],
  };
}
