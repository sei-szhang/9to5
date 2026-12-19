import {
  BLOCKED_MASK,
  CellFlag,
  distance,
  polygonCentroid,
  type BuildingSpec,
  type FloorSpec,
  type PoiKind,
  type RoomType,
  type Vec2,
} from "../core";
import { WORLD_CONFIG, type WorldConfig } from "./config";
import { CollisionGeometry } from "./collision-geometry";
import { describeGeometry, planDoor, wallPieces, type GeometryDescription } from "./geometry";
import { doorInfos, doorIntoRestricted, type DoorInfo } from "./doors";
import { NavGrid } from "./nav-grid";
import { directionToPlan, floorBounds, lengthToPlan, polygonToPlan, toPlan } from "./plan";
import { toGameSpec } from "./scale";
import { floodFromBorder, forCellsInPolygon, forCellsNearSegment } from "./raster";

/** A room in plan meters. */
export interface RoomInfo {
  readonly id: string;
  readonly label: string | undefined;
  readonly name: string | undefined;
  readonly type: RoomType;
  readonly restricted: boolean;
  readonly polygon: readonly Vec2[];
  /** A traversable point inside the room (for tests, NPC targets and "go to room"). */
  readonly interiorPoint: Vec2 | undefined;
}

/** A point of interest in plan meters. */
export interface PoiInfo {
  readonly id: string;
  readonly kind: PoiKind;
  readonly position: Vec2;
  readonly roomId: string | undefined;
}

/** Interaction zone of one connector stop on this floor (doc 07 §1). */
export interface ConnectorZone {
  readonly connectorId: string;
  readonly kind: "stairs" | "elevator";
  readonly name: string;
  readonly position: Vec2;
  readonly radius: number;
  /** Where a player arriving on this floor is placed. */
  readonly arrival: Vec2;
  /** Facing (radians, plan) of an arriving player: away from the connector. */
  readonly arrivalFacing: number;
}

/** Everything derived from one `FloorSpec` (doc 03 §8). Deterministic, never persisted. */
export interface FloorModel {
  readonly floorId: string;
  readonly name: string;
  readonly level: number;
  readonly elevationM: number;
  readonly wallHeightM: number;
  readonly grid: NavGrid;
  /** Room index + 1 per cell (0 = no room). */
  readonly roomIndex: Uint16Array;
  /** Distance in meters from each cell center to the nearest blocking geometry (0 if blocked). */
  readonly clearance: Float32Array;
  /** Best clearance anywhere in the cell (3 × 3 samples): the cell fits an agent this wide. */
  readonly reach: Float32Array;
  /** Exact blocking geometry for clearance and collision (SCR-016). */
  readonly collision: CollisionGeometry;
  readonly rooms: readonly RoomInfo[];
  readonly pois: readonly PoiInfo[];
  readonly connectors: readonly ConnectorZone[];
  /** Doors and openings, for info menus (issue #11). */
  readonly doors: readonly DoorInfo[];
  readonly geometry: GeometryDescription;
  readonly config: WorldConfig;
}

/**
 * Builds the derived model of one floor (doc 07 §1) in game meters: the building is first scaled
 * by its world scale `k` (§1a, {@link toGameSpec}). Throws if the floor does not exist.
 */
export function buildFloorModel(
  building: BuildingSpec,
  floorId: string,
  config: WorldConfig = WORLD_CONFIG,
): FloorModel {
  const spec = toGameSpec(building, config);
  const floor = spec.floors.find((f) => f.id === floorId);
  if (!floor) throw new RangeError(`Unknown floor ${floorId}`);
  const grid = createGrid(floor, config);
  const rooms = floor.rooms.map((r) => ({ spec: r, polygon: polygonToPlan(floor, r.polygon) }));
  rasterizeWalls(floor, grid, config);
  markOutside(grid);
  rasterizeRestricted(floor, grid, rooms);
  rasterizeObstacles(floor, grid);
  carveDoors(floor, grid, rooms, config);
  markWalkable(grid);
  const roomIndex = indexRooms(grid, rooms);
  const collision = collisionGeometry(floor, grid, rooms, config);
  const { clearance, reach } = computeClearance(grid, collision);
  const connectors = connectorZones(spec, floor, grid, clearance, config);
  for (const zone of connectors) markConnector(grid, zone);
  const traversable = (p: Vec2): boolean => isTraversable(grid, reach, p, config.agentRadiusM);
  return {
    floorId: floor.id,
    name: floor.name,
    level: floor.level,
    elevationM: floor.elevationM,
    wallHeightM: floor.wallHeightM,
    grid,
    roomIndex,
    clearance,
    reach,
    collision,
    rooms: rooms.map((r) => roomInfo(r.spec, r.polygon, grid, clearance, config, traversable)),
    pois: floor.pois.map((p) => ({
      id: p.id,
      kind: p.kind,
      position: toPlan(floor, p.position),
      roomId: p.roomId,
    })),
    connectors,
    doors: doorInfos(
      floor,
      rooms.map((r) => ({ id: r.spec.id, polygon: r.polygon })),
      [
        ...rooms.filter((r) => r.spec.restricted).map((r) => r.polygon),
        ...floor.restrictedAreas.map((a) => polygonToPlan(floor, a.polygon)),
      ],
    ),
    geometry: describeGeometry(spec, floor, config),
    config,
  };
}

/**
 * The model of a floor whose building gained points of interest only (the session's computer
 * station): the POIs and the drawn geometry are redone, the navigation grid is kept. Much cheaper
 * than {@link buildFloorModel}, which the station would otherwise need a second time.
 */
export function withBuildingPois(model: FloorModel, building: BuildingSpec): FloorModel {
  const spec = toGameSpec(building, model.config);
  const floor = spec.floors.find((f) => f.id === model.floorId);
  if (!floor) throw new RangeError(`Unknown floor ${model.floorId}`);
  return {
    ...model,
    pois: floor.pois.map((p) => ({
      id: p.id,
      kind: p.kind,
      position: toPlan(floor, p.position),
      roomId: p.roomId,
    })),
    geometry: describeGeometry(spec, floor, model.config),
  };
}

/** True when an agent of `radius` fits somewhere in the cell under the plan point. */
export function isTraversable(
  grid: NavGrid,
  reach: Float32Array,
  p: Vec2,
  radius: number,
): boolean {
  const c = grid.cellOf(p);
  const i = grid.index(c.x, c.y);
  return i >= 0 && !grid.isBlockedIndex(i) && (reach[i] ?? 0) >= radius;
}

function createGrid(floor: FloorSpec, config: WorldConfig): NavGrid {
  const { min, max } = floorBounds(floor);
  const cell = config.navCellM;
  const origin: Vec2 = [min[0] - cell, min[1] - cell];
  const width = Math.ceil((max[0] - min[0]) / cell) + 2;
  const height = Math.ceil((max[1] - min[1]) / cell) + 2;
  return new NavGrid(width, height, origin, cell);
}

function wallHalfWidth(floor: FloorSpec, thicknessPx: number, config: WorldConfig): number {
  return Math.max(lengthToPlan(floor, thicknessPx), config.minWallM) / 2;
}

function rasterizeWalls(floor: FloorSpec, grid: NavGrid, config: WorldConfig): void {
  for (const wall of floor.walls) {
    // At least half a cell, so even thin walls form an unbroken 4-connected barrier (A* does not
    // cut corners), without widening normal walls and narrowing doors and corridors.
    const half = Math.max(wallHalfWidth(floor, wall.thicknessPx, config), grid.cellM / 2);
    forCellsNearSegment(grid, toPlan(floor, wall.a), toPlan(floor, wall.b), half, (x, y) => {
      grid.flags.set(x, y, CellFlag.WALL);
    });
  }
}

function markOutside(grid: NavGrid): void {
  const cells = grid.flags.cells;
  floodFromBorder(
    grid,
    (i) => (cells[i] ?? 0) === 0,
    (i) => {
      cells[i] = CellFlag.OUTSIDE;
    },
  );
}

interface PlanRoom {
  readonly spec: FloorSpec["rooms"][number];
  readonly polygon: Vec2[];
}

function rasterizeRestricted(floor: FloorSpec, grid: NavGrid, rooms: readonly PlanRoom[]): void {
  const polygons = [
    ...rooms.filter((r) => r.spec.restricted).map((r) => r.polygon),
    ...floor.restrictedAreas.map((a) => polygonToPlan(floor, a.polygon)),
  ];
  for (const polygon of polygons) {
    forCellsInPolygon(grid, polygon, (x, y) => {
      grid.flags.add(x, y, CellFlag.RESTRICTED);
    });
  }
}

function rasterizeObstacles(floor: FloorSpec, grid: NavGrid): void {
  for (const o of floor.obstacles) {
    const polygon = polygonToPlan(floor, o.polygon);
    forCellsInPolygon(grid, polygon, (x, y) => {
      grid.flags.add(x, y, CellFlag.OBSTACLE);
    });
    // An obstacle smaller than a cell still blocks the cell under its center.
    const c = grid.cellOf(polygonCentroid(polygon));
    grid.flags.add(c.x, c.y, CellFlag.OBSTACLE);
  }
}

function carveDoors(
  floor: FloorSpec,
  grid: NavGrid,
  rooms: readonly PlanRoom[],
  config: WorldConfig,
): void {
  const restricted = [
    ...rooms.filter((r) => r.spec.restricted).map((r) => r.polygon),
    ...floor.restrictedAreas.map((a) => polygonToPlan(floor, a.polygon)),
  ];
  const thickest = Math.max(
    config.minWallM,
    ...floor.walls.map((w) => lengthToPlan(floor, w.thicknessPx)),
  );
  for (const door of floor.doors) {
    if (doorIntoRestricted(floor, door, restricted)) continue;
    const center = toPlan(floor, door.center);
    const dir = directionToPlan(floor, door.wallAngleRad);
    const halfWidth = lengthToPlan(floor, door.widthPx) / 2;
    const depth = thickest / 2 + grid.cellM;
    const a: Vec2 = [center[0] - dir[0] * halfWidth, center[1] - dir[1] * halfWidth];
    const b: Vec2 = [center[0] + dir[0] * halfWidth, center[1] + dir[1] * halfWidth];
    forCellsNearSegment(grid, a, b, depth, (x, y) => {
      const p = grid.center(x, y);
      const along = (p[0] - center[0]) * dir[0] + (p[1] - center[1]) * dir[1];
      if (Math.abs(along) > halfWidth) return;
      const flags = grid.flags.get(x, y);
      if ((flags & CellFlag.WALL) !== 0) grid.flags.set(x, y, CellFlag.DOOR);
    });
  }
}

function markWalkable(grid: NavGrid): void {
  const cells = grid.flags.cells;
  for (let i = 0; i < cells.length; i += 1) {
    const f = cells[i] ?? 0;
    if ((f & BLOCKED_MASK) === 0) cells[i] = f | CellFlag.WALKABLE;
  }
}

function indexRooms(grid: NavGrid, rooms: readonly PlanRoom[]): Uint16Array {
  const index = new Uint16Array(grid.width * grid.height);
  rooms.forEach((room, i) => {
    forCellsInPolygon(grid, room.polygon, (x, y) => {
      index[y * grid.width + x] = i + 1;
    });
  });
  return index;
}

function computeClearance(
  grid: NavGrid,
  collision: CollisionGeometry,
): { clearance: Float32Array; reach: Float32Array } {
  const n = grid.width * grid.height;
  const clearance = new Float32Array(n);
  const reach = new Float32Array(n);
  const k = grid.cellM / 3;
  for (let y = 0; y < grid.height; y += 1) {
    for (let x = 0; x < grid.width; x += 1) {
      const i = y * grid.width + x;
      if (grid.isBlockedIndex(i)) continue;
      const c = grid.center(x, y);
      const center = Math.max(0, collision.distance(c));
      let best = center;
      for (const dz of [-k, 0, k])
        for (const dx of [-k, 0, k])
          if (dx !== 0 || dz !== 0)
            best = Math.max(best, collision.distance([c[0] + dx, c[1] + dz]));
      clearance[i] = center;
      reach[i] = best;
    }
  }
  return { clearance, reach };
}

/** Walls (split at open doors), obstacles, restricted areas and bars across outside doors. */
function collisionGeometry(
  floor: FloorSpec,
  grid: NavGrid,
  rooms: readonly PlanRoom[],
  config: WorldConfig,
): CollisionGeometry {
  const restricted = [
    ...rooms.filter((r) => r.spec.restricted).map((r) => r.polygon),
    ...floor.restrictedAreas.map((a) => polygonToPlan(floor, a.polygon)),
  ];
  const doors = floor.doors.map((d) => planDoor(floor, d, restricted));
  const pieces = wallPieces(floor, doors, config, false);
  const capsules = pieces.map((w) => ({ a: w.a, b: w.b, half: w.thickness / 2 }));
  for (const d of doors) {
    if (d.closed) continue;
    const outward = [1, -1].find((s) => {
      const probe: Vec2 = [
        d.center[0] + d.normal[0] * s * 0.45,
        d.center[1] + d.normal[1] * s * 0.45,
      ];
      return (grid.flagsAt(probe) & CellFlag.OUTSIDE) !== 0;
    });
    if (outward === undefined) continue;
    const off = 0.3 * outward;
    const c: Vec2 = [d.center[0] + d.normal[0] * off, d.center[1] + d.normal[1] * off];
    const h = d.width / 2 + 0.1;
    capsules.push({
      a: [c[0] - d.dir[0] * h, c[1] - d.dir[1] * h],
      b: [c[0] + d.dir[0] * h, c[1] + d.dir[1] * h],
      half: 0.05,
    });
  }
  const solids = [
    ...floor.obstacles.map((o) => ({ polygon: polygonToPlan(floor, o.polygon) })),
    ...restricted.map((polygon) => ({ polygon })),
  ];
  return new CollisionGeometry(capsules, solids);
}

function connectorZones(
  spec: BuildingSpec,
  floor: FloorSpec,
  grid: NavGrid,
  clearance: Float32Array,
  config: WorldConfig,
): ConnectorZone[] {
  const zones: ConnectorZone[] = [];
  for (const c of spec.connectors) {
    for (const stop of c.stops) {
      if (stop.floorId !== floor.id) continue;
      const position = toPlan(floor, stop.position);
      const arrival = arrivalPoint(grid, clearance, position, config);
      zones.push({
        connectorId: c.id,
        kind: c.kind,
        name: c.name,
        position,
        radius: config.connectorRadiusM,
        arrival,
        arrivalFacing: Math.atan2(arrival[1] - position[1], arrival[0] - position[0]),
      });
    }
  }
  return zones;
}

/**
 * Nearest traversable cell at least `arrivalMinM` from the badge (doc 07 §1). Prefers distance
 * close to the minimum, then more clearance (toward the room interior), then the lower index.
 */
function arrivalPoint(
  grid: NavGrid,
  clearance: Float32Array,
  badge: Vec2,
  config: WorldConfig,
): Vec2 {
  const reach = Math.ceil((config.arrivalMinM * 3) / grid.cellM);
  const c = grid.cellOf(badge);
  let best: Vec2 = badge;
  let bestScore = Infinity;
  for (let y = c.y - reach; y <= c.y + reach; y += 1) {
    for (let x = c.x - reach; x <= c.x + reach; x += 1) {
      const p = grid.center(x, y);
      const d = distance(p, badge);
      if (d < config.arrivalMinM) continue;
      const i = grid.index(x, y);
      const clear = i >= 0 ? (clearance[i] ?? 0) : 0;
      if (i < 0 || grid.isBlockedIndex(i) || clear < config.agentRadiusM + 0.05) continue;
      const score = (d - config.arrivalMinM) * 10 - Math.min(clear, 1.5) + i * 1e-9;
      if (score < bestScore) {
        bestScore = score;
        best = p;
      }
    }
  }
  return best;
}

function markConnector(grid: NavGrid, zone: ConnectorZone): void {
  forCellsNearSegment(grid, zone.position, zone.position, zone.radius, (x, y) => {
    if (grid.isOpen(x, y)) grid.flags.add(x, y, CellFlag.CONNECTOR);
  });
}

function roomInfo(
  room: FloorSpec["rooms"][number],
  polygon: Vec2[],
  grid: NavGrid,
  clearance: Float32Array,
  config: WorldConfig,
  traversable: (p: Vec2) => boolean,
): RoomInfo {
  return {
    id: room.id,
    label: room.label,
    name: room.name,
    type: room.type,
    restricted: room.restricted,
    polygon,
    interiorPoint: room.restricted
      ? undefined
      : interiorPoint(polygon, grid, clearance, config, traversable),
  };
}

/** The traversable cell inside the polygon with the most clearance (ties: nearest the centroid). */
function interiorPoint(
  polygon: Vec2[],
  grid: NavGrid,
  clearance: Float32Array,
  config: WorldConfig,
  traversable: (p: Vec2) => boolean,
): Vec2 | undefined {
  const centroid = polygonCentroid(polygon);
  if (traversable(centroid) && clearanceAt(grid, clearance, centroid) >= 2 * config.agentRadiusM)
    return centroid;
  let best: Vec2 | undefined;
  let bestScore = -Infinity;
  forCellsInPolygon(grid, polygon, (x, y) => {
    const p = grid.center(x, y);
    if (!traversable(p)) return;
    const score = Math.min(clearanceAt(grid, clearance, p), 1) - distance(p, centroid) * 0.01;
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  });
  return best;
}

function clearanceAt(grid: NavGrid, clearance: Float32Array, p: Vec2): number {
  const c = grid.cellOf(p);
  const i = grid.index(c.x, c.y);
  return i >= 0 ? (clearance[i] ?? 0) : 0;
}
