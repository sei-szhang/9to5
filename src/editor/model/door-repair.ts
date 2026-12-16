import {
  BUILDING_DEFAULTS,
  distanceToSegment,
  type DoorSpec,
  type Vec2,
  type WallSpec,
} from "../../core";
import type { BuildingDraft, EditorFloor } from "./draft";

/** What `repairDoors` changed. */
export interface DoorRepair {
  readonly floors: readonly EditorFloor[];
  /** Doors moved onto their nearest wall. */
  readonly moved: number;
  /** Doors with no wall near enough, removed. */
  readonly removed: number;
}

/** The same test as invariant 2 (door within 2 × thickness of its host wall). */
function nearWall(center: Vec2, widthPx: number, wall: WallSpec): boolean {
  const slack = BUILDING_DEFAULTS.doorHostWallToleranceThicknesses * wall.thicknessPx;
  const dx = wall.b[0] - wall.a[0];
  const dy = wall.b[1] - wall.a[1];
  const len = Math.hypot(dx, dy);
  const offLine =
    len === 0
      ? Math.hypot(center[0] - wall.a[0], center[1] - wall.a[1])
      : Math.abs(dx * (center[1] - wall.a[1]) - dy * (center[0] - wall.a[0])) / len;
  return offLine <= slack && distanceToSegment(center, wall.a, wall.b) <= widthPx / 2 + slack;
}

function hostsOk(door: DoorSpec, walls: ReadonlyMap<string, WallSpec>): boolean {
  return door.hostWallIds.every((id) => {
    const w = walls.get(id);
    return w !== undefined && nearWall(door.center, door.widthPx, w);
  });
}

/** `p` projected onto segment a–b, kept half a door width from the ends when the wall allows. */
function projectOnto(p: Vec2, w: WallSpec, halfWidth: number): Vec2 {
  const dx = w.b[0] - w.a[0];
  const dy = w.b[1] - w.a[1];
  const len = Math.hypot(dx, dy);
  if (len === 0) return [w.a[0], w.a[1]];
  const t = ((p[0] - w.a[0]) * dx + (p[1] - w.a[1]) * dy) / len;
  const margin = Math.min(halfWidth, len / 2);
  const s = Math.min(len - margin, Math.max(margin, t)) / len;
  return [w.a[0] + dx * s, w.a[1] + dy * s];
}

/** One door re-hosted on the nearest wall, or undefined when no wall is near enough. */
function rehost(door: DoorSpec, walls: readonly WallSpec[]): DoorSpec | undefined {
  let best: WallSpec | undefined;
  let bestD = Infinity;
  for (const w of walls) {
    const d = distanceToSegment(door.center, w.a, w.b);
    if (d < bestD) [best, bestD] = [w, d];
  }
  if (!best || bestD > Math.max(door.widthPx, 3 * best.thicknessPx)) return undefined;
  const center = projectOnto(door.center, best, door.widthPx / 2);
  const angle = Math.atan2(best.b[1] - best.a[1], best.b[0] - best.a[0]);
  const wallAngleRad = ((angle % Math.PI) + Math.PI) % Math.PI;
  // Keep every wall the moved door still sits on (a door often spans two collinear pieces).
  const hostWallIds = walls
    .filter((w) => w === best || nearWall(center, door.widthPx, w))
    .filter(
      (w) =>
        w === best ||
        Math.abs(Math.sin(Math.atan2(w.b[1] - w.a[1], w.b[0] - w.a[0]) - angle)) < 0.1,
    )
    .map((w) => w.id);
  return {
    ...door,
    center: [center[0], center[1]],
    wallAngleRad: wallAngleRad >= Math.PI ? 0 : wallAngleRad,
    hostWallIds,
  };
}

/**
 * Fixes "Door is too far from host wall" before saving (issue #2 feedback 6): each door whose host
 * walls are missing or too far is moved onto its nearest wall (and re-hosted there); a door with no
 * wall within its own width is removed. The user can't fix this by hand, so save repairs it and
 * says how many doors it touched.
 */
export function repairDoors(draft: BuildingDraft): DoorRepair {
  let moved = 0;
  let removed = 0;
  const floors = draft.floors.map((f) => {
    const byId = new Map(f.walls.map((w) => [w.id, w]));
    if (f.doors.every((d) => hostsOk(d, byId))) return f;
    const doors: DoorSpec[] = [];
    for (const d of f.doors) {
      if (hostsOk(d, byId)) {
        doors.push(d);
        continue;
      }
      const fixed = rehost(d, f.walls);
      if (fixed) {
        doors.push(fixed);
        moved += 1;
      } else removed += 1;
    }
    return { ...f, doors };
  });
  return { floors, moved, removed };
}
