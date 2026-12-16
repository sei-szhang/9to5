import { BUILDING_DEFAULTS } from "../config/app-config";
import {
  isCounterClockwise,
  isSimplePolygon,
  polygonArea,
  polygonContains,
} from "../geometry/polygon";
import { distanceToSegment } from "../geometry/segment";
import type { Vec2 } from "../geometry/vec2";
import type { BuildingSpec, FloorSpec } from "./building";

/** One invariant violation, with the offending element when there is one (doc 03 §7). */
export interface BuildingIssue {
  readonly code: string;
  readonly message: string;
  readonly elementId?: string;
}

/** Optional checks that need derived models (`world`), injected by the caller. */
export interface InvariantOptions {
  /** True when the pixel position is walkable on the floor. Without it, a geometric approximation is used. */
  readonly isWalkable?: (floorId: string, position: Vec2) => boolean;
}

type Issues = BuildingIssue[];

/** Checks the invariants of doc 03 §7 plus ID uniqueness and internal references. */
export function checkBuildingInvariants(
  spec: BuildingSpec,
  options: InvariantOptions = {},
): BuildingIssue[] {
  const issues: Issues = [];
  checkFloorOrder(spec, issues);
  checkUniqueIds(spec, issues);
  for (const floor of spec.floors) {
    checkRooms(floor, issues);
    checkDoors(floor, issues);
    checkElementRefs(floor, issues);
  }
  checkConnectors(spec, issues);
  checkMarkers(spec, options, issues);
  return issues;
}

/** Invariant 5: unique levels, sorted ascending, elevation increasing with level. */
function checkFloorOrder(spec: BuildingSpec, issues: Issues): void {
  const levels = new Set<number>();
  spec.floors.forEach((floor, i) => {
    if (levels.has(floor.level)) {
      issues.push({
        code: "INV_FLOOR_LEVEL_DUPLICATE",
        message: `Level ${floor.level} is used twice.`,
        elementId: floor.id,
      });
    }
    levels.add(floor.level);
    const previous = spec.floors[i - 1];
    if (previous && floor.level < previous.level) {
      issues.push({
        code: "INV_FLOOR_ORDER",
        message: "Floors must be sorted by level.",
        elementId: floor.id,
      });
    }
    if (previous && floor.level > previous.level && floor.elevationM <= previous.elevationM) {
      issues.push({
        code: "INV_FLOOR_ELEVATION",
        message: `Floor ${floor.id} must be higher than ${previous.id}.`,
        elementId: floor.id,
      });
    }
  });
}

/** Element and floor IDs are unique across the building. */
function checkUniqueIds(spec: BuildingSpec, issues: Issues): void {
  const seen = new Set<string>();
  const visit = (id: string): void => {
    if (seen.has(id))
      issues.push({ code: "INV_DUPLICATE_ID", message: `ID ${id} is used twice.`, elementId: id });
    seen.add(id);
  };
  for (const floor of spec.floors) {
    visit(floor.id);
    for (const list of [floor.walls, floor.doors, floor.rooms, floor.pois, floor.obstacles]) {
      list.forEach((e) => {
        visit(e.id);
      });
    }
    for (const list of [floor.bookableAreas, floor.restrictedAreas, floor.texts]) {
      list.forEach((e) => {
        visit(e.id);
      });
    }
  }
  spec.connectors.forEach((c) => {
    visit(c.id);
  });
}

/** Invariant 1: room polygons are simple, counter-clockwise (positive signed area) and non-empty. */
function checkRooms(floor: FloorSpec, issues: Issues): void {
  for (const room of floor.rooms) {
    if (!isSimplePolygon(room.polygon)) {
      issues.push({
        code: "INV_ROOM_NOT_SIMPLE",
        message: "Room outline crosses itself.",
        elementId: room.id,
      });
    } else if (polygonArea(room.polygon) <= 0) {
      issues.push({ code: "INV_ROOM_EMPTY", message: "Room has no area.", elementId: room.id });
    } else if (!isCounterClockwise(room.polygon)) {
      issues.push({
        code: "INV_ROOM_ORIENTATION",
        message: "Room outline must be counter-clockwise.",
        elementId: room.id,
      });
    }
  }
}

/**
 * Invariant 2 (SCR-023): the door center lies within `slack` of the host wall's line, and the gap
 * touches the wall: a host wall that ends at the gap edge is half a door width from the center.
 */
export function doorNearWall(
  center: Vec2,
  widthPx: number,
  wall: { readonly a: Vec2; readonly b: Vec2 },
  slack: number,
): boolean {
  const dx = wall.b[0] - wall.a[0];
  const dy = wall.b[1] - wall.a[1];
  const len = Math.hypot(dx, dy);
  const offLine =
    len === 0
      ? Math.hypot(center[0] - wall.a[0], center[1] - wall.a[1])
      : Math.abs(dx * (center[1] - wall.a[1]) - dy * (center[0] - wall.a[0])) / len;
  return offLine <= slack && distanceToSegment(center, wall.a, wall.b) <= widthPx / 2 + slack;
}

/** Invariant 2: every door lies within 2 × thickness of each host wall, and host walls exist. */
function checkDoors(floor: FloorSpec, issues: Issues): void {
  const walls = new Map(floor.walls.map((w) => [w.id, w]));
  const tolerance = BUILDING_DEFAULTS.doorHostWallToleranceThicknesses;
  for (const door of floor.doors) {
    for (const wallId of door.hostWallIds) {
      const wall = walls.get(wallId);
      if (!wall) {
        issues.push({
          code: "INV_DOOR_HOST_MISSING",
          message: `Host wall ${wallId} does not exist.`,
          elementId: door.id,
        });
      } else if (!doorNearWall(door.center, door.widthPx, wall, tolerance * wall.thicknessPx)) {
        issues.push({
          code: "INV_DOOR_HOST_DISTANCE",
          message: `Door is too far from host wall ${wallId}.`,
          elementId: door.id,
        });
      }
    }
  }
}

/** POIs and bookable areas reference rooms on their own floor. */
function checkElementRefs(floor: FloorSpec, issues: Issues): void {
  const rooms = new Set(floor.rooms.map((r) => r.id));
  for (const item of [...floor.pois, ...floor.bookableAreas]) {
    if (item.roomId !== undefined && !rooms.has(item.roomId)) {
      issues.push({
        code: "INV_ROOM_REF",
        message: `Room ${item.roomId} does not exist on ${floor.id}.`,
        elementId: item.id,
      });
    }
  }
}

/** Invariant 3: connector stops reference existing floors, at most once each. */
function checkConnectors(spec: BuildingSpec, issues: Issues): void {
  const floors = new Map(spec.floors.map((f) => [f.id, f]));
  for (const connector of spec.connectors) {
    const used = new Set<string>();
    for (const stop of connector.stops) {
      const floor = floors.get(stop.floorId);
      if (!floor) {
        issues.push({
          code: "INV_CONNECTOR_FLOOR",
          message: `Floor ${stop.floorId} does not exist.`,
          elementId: connector.id,
        });
        continue;
      }
      if (used.has(stop.floorId)) {
        issues.push({
          code: "INV_CONNECTOR_DUPLICATE_FLOOR",
          message: `Floor ${stop.floorId} appears twice.`,
          elementId: connector.id,
        });
      }
      used.add(stop.floorId);
      if (stop.poiId !== undefined && !floor.pois.some((p) => p.id === stop.poiId)) {
        issues.push({
          code: "INV_POI_REF",
          message: `POI ${stop.poiId} does not exist.`,
          elementId: connector.id,
        });
      }
    }
  }
}

/** Invariant 4: markers reference existing floors, rooms and POIs; desks and vendors are walkable. */
function checkMarkers(spec: BuildingSpec, options: InvariantOptions, issues: Issues): void {
  const floors = new Map(spec.floors.map((f) => [f.id, f]));
  const walkable =
    options.isWalkable ??
    ((floorId: string, p: Vec2) => approximatelyWalkable(floors.get(floorId), p));
  const place = (
    label: string,
    floorId: string,
    position: Vec2 | undefined,
    mustWalk: boolean,
  ): FloorSpec | undefined => {
    const floor = floors.get(floorId);
    if (!floor) {
      issues.push({
        code: "INV_MARKER_FLOOR",
        message: `${label}: floor ${floorId} does not exist.`,
      });
      return undefined;
    }
    if (mustWalk && position && !walkable(floorId, position)) {
      issues.push({
        code: "INV_MARKER_NOT_WALKABLE",
        message: `${label} is not on a walkable spot.`,
      });
    }
    return floor;
  };
  const m = spec.markers;
  if (m.spawn) place("Spawn", m.spawn.floorId, m.spawn.position, true);
  m.startDesks.forEach((d, i) => {
    const floor = place(`Start desk ${i + 1}`, d.floorId, d.position, true);
    if (floor && d.poiId !== undefined && !floor.pois.some((p) => p.id === d.poiId)) {
      issues.push({
        code: "INV_POI_REF",
        message: `Start desk ${i + 1}: POI ${d.poiId} does not exist.`,
      });
    }
  });
  m.vendors.forEach((v, i) => place(`Vendor ${i + 1}`, v.floorId, v.position, true));
  for (const [key, home] of Object.entries(m.npcHomes))
    place(`NPC home ${key}`, home.floorId, home.position, false);
  for (const [label, ref] of [
    ["IT room", m.itRoom],
    ["Training room", m.trainingRoom],
  ] as const) {
    if (!ref) continue;
    const floor = place(label, ref.floorId, undefined, false);
    if (floor && !floor.rooms.some((r) => r.id === ref.roomId)) {
      issues.push({
        code: "INV_ROOM_REF",
        message: `${label}: room ${ref.roomId} does not exist.`,
      });
    }
  }
  for (const [key, extra] of Object.entries(m.extra))
    place(`Marker ${key}`, extra.floorId, extra.position, false);
}

/** Without a nav grid: inside the image and not inside a restricted area or obstacle. */
function approximatelyWalkable(floor: FloorSpec | undefined, p: Vec2): boolean {
  if (!floor) return false;
  const inImage =
    p[0] >= 0 && p[1] >= 0 && p[0] < floor.source.widthPx && p[1] < floor.source.heightPx;
  const blocked = [...floor.restrictedAreas, ...floor.obstacles].some((a) =>
    polygonContains(a.polygon, p),
  );
  return inImage && !blocked;
}
