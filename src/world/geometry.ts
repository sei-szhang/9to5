import {
  closestPointOnSegment,
  distance,
  distanceToSegment,
  polygonCentroid,
  type BuildingSpec,
  type FloorSpec,
  type PoiKind,
  type RoomType,
  type Vec2,
} from "../core";
import type { WorldConfig } from "./config";
import { doorIntoRestricted } from "./doors";
import { directionToPlan, lengthToPlan, polygonToPlan, toPlan } from "./plan";
import { triangulate } from "./triangulate";

/** Floor slab materials (doc 07 §4). */
export type FloorMaterial = "base" | "office" | "conference" | "kitchen" | "restroom";

/** Box batches drawn with instancing. */
export type BoxKind =
  "lintel" | "door-leaf" | "door-closed" | "restricted-frame" | "column" | "shaft" | "stair";

/** Procedural prop kinds (doc 07 §3). */
export type PropKind =
  | "desk"
  /** The player's computer station (issue #40), drawn apart from ordinary desks. */
  | "computer"
  | "printer"
  | "water"
  | "counter"
  | "fridge"
  | "restroom-sign"
  | "mail"
  | "recycling"
  | "sofa"
  | "elevator-doors"
  | "stairs-arrow"
  | "exit-sign"
  | "vending"
  | "cafe"
  /** Generic sign post for POI kinds without their own prop (issue #20). */
  | "marker";

/** A 3D position: plan x, height y, plan z. */
export type Vec3 = readonly [number, number, number];

/**
 * An oriented box: `position` is the center of its base, `size` is (length along its own x,
 * height, depth), `rotationY` turns its x axis onto the plan direction (Three.js convention).
 */
export interface BoxInstance {
  readonly position: Vec3;
  readonly size: Vec3;
  readonly rotationY: number;
}

/** One wall piece between door gaps; also the input of the cutaway (doc 07 §6). */
export interface WallPiece {
  readonly a: Vec2;
  readonly b: Vec2;
  readonly thickness: number;
  readonly height: number;
  readonly exterior: boolean;
}

/** Triangulated plan polygon (x, z pairs) with triangle indices. */
export interface PlanMesh {
  readonly positions: Float32Array;
  readonly indices: Uint32Array;
}

/** Plain-data description of a floor's static geometry (doc 07 §2). No Three.js types. */
export interface GeometryDescription {
  readonly slabs: readonly (PlanMesh & { readonly material: FloorMaterial })[];
  readonly walls: readonly WallPiece[];
  readonly boxes: readonly { readonly kind: BoxKind; readonly instances: readonly BoxInstance[] }[];
  readonly props: readonly {
    readonly kind: PropKind;
    readonly position: Vec2;
    readonly rotationY: number;
  }[];
  readonly plaques: readonly {
    readonly text: string;
    readonly subtext: string | undefined;
    readonly position: Vec3;
    readonly rotationY: number;
    readonly closed: boolean;
  }[];
  readonly decals: readonly PlanMesh[];
}

const MATERIAL_BY_TYPE: Partial<Record<RoomType, FloorMaterial>> = {
  office: "office",
  "open-work": "office",
  hoteling: "office",
  conference: "conference",
  kitchen: "kitchen",
  break: "kitchen",
  restroom: "restroom",
};

const PROP_BY_POI: Partial<Record<PoiKind, PropKind>> = {
  workstation: "desk",
  printer: "printer",
  water: "water",
  food: "counter",
  appliance: "fridge",
  restroom: "restroom-sign",
  mail: "mail",
  recycling: "recycling",
  seating: "sofa",
  elevator: "elevator-doors",
  "stairs-up": "stairs-arrow",
  "stairs-down": "stairs-arrow",
  exit: "exit-sign",
};

/** Id suffix of the session-only computer station POI (issue #40). */
export const STATION_POI_SUFFIX = "-poi-station";

/** Whether a POI is the player's computer station. */
export function isStationPoi(id: string): boolean {
  return id.endsWith(STATION_POI_SUFFIX);
}

/** Three.js Y rotation that maps the local x axis onto plan direction `d`. */
export function rotationForDirection(d: Vec2): number {
  return Math.atan2(-d[1], d[0]);
}

/** Three.js Y rotation that maps the local +z axis (a prop's front) onto plan direction `d`. */
export function rotationFacing(d: Vec2): number {
  return Math.atan2(d[0], d[1]);
}

/** Builds the geometry description of one floor (doc 07 §2). */
export function describeGeometry(
  spec: BuildingSpec,
  floor: FloorSpec,
  config: WorldConfig,
): GeometryDescription {
  const restrictedPolys = [
    ...floor.rooms.filter((r) => r.restricted).map((r) => polygonToPlan(floor, r.polygon)),
    ...floor.restrictedAreas.map((a) => polygonToPlan(floor, a.polygon)),
  ];
  const doors = floor.doors.map((d) => planDoor(floor, d, restrictedPolys));
  const walls = wallPieces(floor, doors, config);
  return {
    slabs: floor.rooms.map((r) => ({
      material: MATERIAL_BY_TYPE[r.type] ?? "base",
      ...planMesh(polygonToPlan(floor, r.polygon)),
    })),
    walls,
    boxes: [
      // No lintel over open passages (issue #2 feedback 4): it hid the view between open areas.
      {
        kind: "lintel",
        instances: doors.filter((d) => d.kind !== "opening").map((d) => lintel(d, floor, config)),
      },
      {
        kind: "door-leaf",
        instances: doors
          .filter((d) => !d.closed)
          .flatMap((d) => leaves(d, config, config.doorOpenRad)),
      },
      {
        kind: "door-closed",
        instances: doors.filter((d) => d.closed).flatMap((d) => leaves(d, config, 0)),
      },
      {
        kind: "restricted-frame",
        instances: doors.filter((d) => d.closed).flatMap((d) => restrictedFrame(d, config)),
      },
      ...obstacleBoxes(floor, config),
    ],
    props: props(spec, floor, walls),
    plaques: plaques(floor, doors, walls),
    decals: floor.bookableAreas.map((b) => planMesh(polygonToPlan(floor, b.polygon))),
  };
}

/** Triangulates a plan polygon. */
export function planMesh(polygon: readonly Vec2[]): PlanMesh {
  const positions = new Float32Array(polygon.length * 2);
  polygon.forEach((p, i) => {
    positions[i * 2] = p[0];
    positions[i * 2 + 1] = p[1];
  });
  return { positions, indices: Uint32Array.from(triangulate(polygon)) };
}

/** A door in plan meters. */
export interface PlanDoor {
  readonly id: string;
  readonly kind: "single" | "double" | "opening";
  readonly center: Vec2;
  readonly dir: Vec2;
  readonly normal: Vec2;
  readonly width: number;
  readonly leafLength: number;
  readonly swingSide: number;
  readonly hinge: "start" | "end" | undefined;
  readonly hostWallIds: readonly string[];
  readonly closed: boolean;
}

/** Converts a door to plan meters; `closed` when it leads into a restricted room. */
export function planDoor(
  floor: FloorSpec,
  d: FloorSpec["doors"][number],
  restricted: readonly (readonly Vec2[])[],
): PlanDoor {
  const dir = directionToPlan(floor, d.wallAngleRad);
  const width = lengthToPlan(floor, d.widthPx);
  return {
    id: d.id,
    kind: d.kind,
    center: toPlan(floor, d.center),
    dir,
    normal: [-dir[1], dir[0]],
    width,
    leafLength: d.leafLengthPx === undefined ? width : lengthToPlan(floor, d.leafLengthPx),
    swingSide: d.swingSide,
    hinge: d.hinge,
    hostWallIds: d.hostWallIds,
    closed: d.kind !== "opening" && doorIntoRestricted(floor, d, restricted),
  };
}

function wallThickness(
  floor: FloorSpec,
  thicknessPx: number,
  exterior: boolean,
  c: WorldConfig,
): number {
  const own = Math.max(lengthToPlan(floor, thicknessPx), c.minWallM);
  const t = exterior ? Math.max(own, c.minWallM * c.exteriorThicknessFactor) : own;
  return Math.min(t, c.maxWallM);
}

/**
 * Splits every wall at the gaps of the doors it hosts (doc 07 §2). With `cutClosed` false,
 * closed doors leave no gap (collision: they are solid).
 */
export function wallPieces(
  floor: FloorSpec,
  doors: readonly PlanDoor[],
  config: WorldConfig,
  cutClosed = true,
): WallPiece[] {
  const pieces: WallPiece[] = [];
  for (const wall of floor.walls) {
    const a = toPlan(floor, wall.a);
    const b = toPlan(floor, wall.b);
    const len = distance(a, b);
    if (len < 1e-6) continue;
    const u: Vec2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const thickness = wallThickness(floor, wall.thicknessPx, wall.kind === "exterior", config);
    const cuts = doors
      .filter((d) => cutClosed || !d.closed)
      .filter(
        (d) => d.hostWallIds.includes(wall.id) || distanceToSegment(d.center, a, b) < thickness,
      )
      .map((d) => {
        const t = (d.center[0] - a[0]) * u[0] + (d.center[1] - a[1]) * u[1];
        return [t - d.width / 2, t + d.width / 2] as const;
      })
      .sort((p, q) => p[0] - q[0]);
    let start = 0;
    for (const [lo, hi] of [...cuts, [len, len] as const]) {
      const end = Math.min(lo, len);
      if (end - start > 0.01) {
        pieces.push({
          a: [a[0] + u[0] * start, a[1] + u[1] * start],
          b: [a[0] + u[0] * end, a[1] + u[1] * end],
          thickness,
          height: floor.wallHeightM,
          exterior: wall.kind === "exterior",
        });
      }
      start = Math.max(start, hi);
    }
  }
  return pieces;
}

function hostThickness(floor: FloorSpec, d: PlanDoor, config: WorldConfig): number {
  const host = floor.walls.find((w) => d.hostWallIds.includes(w.id));
  return host
    ? wallThickness(floor, host.thicknessPx, host.kind === "exterior", config)
    : config.minWallM;
}

function lintel(d: PlanDoor, floor: FloorSpec, config: WorldConfig): BoxInstance {
  const height = Math.max(floor.wallHeightM - config.lintelBottomM, 0.05);
  return {
    position: [d.center[0], config.lintelBottomM, d.center[1]],
    size: [d.width, height, hostThickness(floor, d, config)],
    rotationY: rotationForDirection(d.dir),
  };
}

/** Door leaves: hinged at the jamb, opened by `angle` toward the swing side (doc 07 §2). */
function leaves(d: PlanDoor, config: WorldConfig, angle: number): BoxInstance[] {
  if (d.kind === "opening") return [];
  const jambs: { hinge: Vec2; closedDir: Vec2; length: number }[] = [];
  const start: Vec2 = [
    d.center[0] - (d.dir[0] * d.width) / 2,
    d.center[1] - (d.dir[1] * d.width) / 2,
  ];
  const end: Vec2 = [
    d.center[0] + (d.dir[0] * d.width) / 2,
    d.center[1] + (d.dir[1] * d.width) / 2,
  ];
  const back: Vec2 = [-d.dir[0], -d.dir[1]];
  if (d.kind === "double") {
    jambs.push({ hinge: start, closedDir: d.dir, length: d.width / 2 });
    jambs.push({ hinge: end, closedDir: back, length: d.width / 2 });
  } else if (d.hinge === "end") {
    jambs.push({ hinge: end, closedDir: back, length: Math.min(d.leafLength, d.width) });
  } else {
    jambs.push({ hinge: start, closedDir: d.dir, length: Math.min(d.leafLength, d.width) });
  }
  const side = d.swingSide === 0 ? 1 : d.swingSide;
  return jambs.map((j) => {
    const leafDir: Vec2 = [
      Math.cos(angle) * j.closedDir[0] + Math.sin(angle) * d.normal[0] * side,
      Math.cos(angle) * j.closedDir[1] + Math.sin(angle) * d.normal[1] * side,
    ];
    return {
      position: [
        j.hinge[0] + (leafDir[0] * j.length) / 2,
        0,
        j.hinge[1] + (leafDir[1] * j.length) / 2,
      ],
      size: [j.length, config.doorLeafHeightM, config.doorLeafThicknessM],
      rotationY: rotationForDirection(leafDir),
    };
  });
}

/** Frame bar width and how far it stands proud of the closed leaf (issue #37). */
const FRAME_BAR_M = 0.08;
const FRAME_PROUD_M = 0.04;

/**
 * A red frame (two posts and a head) around a closed door into a restricted area, so it reads
 * differently from an ordinary gray door (issue #37).
 */
function restrictedFrame(d: PlanDoor, config: WorldConfig): BoxInstance[] {
  if (d.kind === "opening") return [];
  const rotationY = rotationForDirection(d.dir);
  const depth = config.doorLeafThicknessM + 2 * FRAME_PROUD_M;
  const h = config.doorLeafHeightM;
  const post = (t: number): BoxInstance => ({
    position: [d.center[0] + d.dir[0] * t, 0, d.center[1] + d.dir[1] * t],
    size: [FRAME_BAR_M, h, depth],
    rotationY,
  });
  const half = d.width / 2 - FRAME_BAR_M / 2;
  return [
    post(-half),
    post(half),
    {
      position: [d.center[0], h - FRAME_BAR_M, d.center[1]],
      size: [d.width, FRAME_BAR_M, depth],
      rotationY,
    },
  ];
}

function obstacleBoxes(
  floor: FloorSpec,
  config: WorldConfig,
): { kind: BoxKind; instances: BoxInstance[] }[] {
  const columns: BoxInstance[] = [];
  const shafts: BoxInstance[] = [];
  const stairs: BoxInstance[] = [];
  for (const o of floor.obstacles) {
    const poly = polygonToPlan(floor, o.polygon);
    const xs = poly.map((p) => p[0]);
    const zs = poly.map((p) => p[1]);
    const min: Vec2 = [Math.min(...xs), Math.min(...zs)];
    const max: Vec2 = [Math.max(...xs), Math.max(...zs)];
    if (o.kind === "stair-treads") stairs.push(...stairSteps(floor, min, max, config));
    else {
      const box: BoxInstance = {
        position: [(min[0] + max[0]) / 2, 0, (min[1] + max[1]) / 2],
        size: [max[0] - min[0], floor.wallHeightM, max[1] - min[1]],
        rotationY: 0,
      };
      (o.kind === "shaft" ? shafts : columns).push(box);
    }
  }
  return [
    { kind: "column", instances: columns },
    { kind: "shaft", instances: shafts },
    { kind: "stair", instances: stairs },
  ];
}

/** A stepped block rising along the long axis, away from the nearest stairs badge. */
function stairSteps(floor: FloorSpec, min: Vec2, max: Vec2, config: WorldConfig): BoxInstance[] {
  const alongX = max[0] - min[0] >= max[1] - min[1];
  const center: Vec2 = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2];
  const badges = floor.pois.filter((p) => p.kind === "stairs-up" || p.kind === "stairs-down");
  const nearest = badges
    .map((p) => toPlan(floor, p.position))
    .sort((p, q) => distance(p, center) - distance(q, center))[0];
  const rising = nearest ? (alongX ? nearest[0] < center[0] : nearest[1] < center[1]) : true;
  const n = config.stairSteps;
  const length = alongX ? max[0] - min[0] : max[1] - min[1];
  const depth = alongX ? max[1] - min[1] : max[0] - min[0];
  const maxHeight = 1.2;
  const steps: BoxInstance[] = [];
  for (let i = 0; i < n; i += 1) {
    const k = rising ? i : n - 1 - i;
    const t = (k + 0.5) / n;
    const pos = alongX
      ? ([min[0] + t * length, 0, center[1]] as const)
      : ([center[0], 0, min[1] + t * length] as const);
    steps.push({
      position: pos,
      size: alongX
        ? [length / n, ((i + 1) / n) * maxHeight, depth]
        : [depth, ((i + 1) / n) * maxHeight, length / n],
      rotationY: 0,
    });
  }
  return steps;
}

/** Unit normal from the nearest wall piece toward `p` (props stand with their back to it). */
function awayFromNearestWall(p: Vec2, walls: readonly WallPiece[]): Vec2 {
  let best: Vec2 = [0, 1];
  let bestD = Infinity;
  for (const w of walls) {
    const q = closestPointOnSegment(p, w.a, w.b);
    const d = distance(p, q);
    if (d < bestD && d > 1e-6) {
      bestD = d;
      best = [(p[0] - q[0]) / d, (p[1] - q[1]) / d];
    }
  }
  return best;
}

function props(
  spec: BuildingSpec,
  floor: FloorSpec,
  walls: readonly WallPiece[],
): GeometryDescription["props"] {
  const out: { kind: PropKind; position: Vec2; rotationY: number }[] = [];
  for (const poi of floor.pois) {
    const kind = isStationPoi(poi.id) ? "computer" : (PROP_BY_POI[poi.kind] ?? "marker");
    const position = toPlan(floor, poi.position);
    out.push({ kind, position, rotationY: rotationFacing(awayFromNearestWall(position, walls)) });
  }
  for (const v of spec.markers.vendors) {
    if (v.floorId !== floor.id) continue;
    const position = toPlan(floor, v.position);
    out.push({
      kind: v.kind,
      position,
      rotationY: rotationFacing(awayFromNearestWall(position, walls)),
    });
  }
  return out;
}

/** How far a wall runs on unbroken from a door's jamb toward `side` (±1 along `dir`), up to 3 m. */
function flatRun(
  door: PlanDoor,
  side: 1 | -1,
  walls: readonly WallPiece[],
  doors: readonly PlanDoor[],
): number {
  for (let t = 0.1; t <= 3; t += 0.1) {
    const along = door.width / 2 + t;
    const p: Vec2 = [
      door.center[0] + door.dir[0] * side * along,
      door.center[1] + door.dir[1] * side * along,
    ];
    const onWall = walls.some((w) => distanceToSegment(p, w.a, w.b) < 0.06);
    const inDoor = doors.some(
      (d) => d !== door && Math.hypot(p[0] - d.center[0], p[1] - d.center[1]) < d.width / 2 + 0.1,
    );
    if (!onWall || inDoor) return t - 0.1;
  }
  return 3;
}

/** One plaque for a door into a room: outside the room, on the jamb side with the longer flat wall. */
function doorPlaque(
  room: FloorSpec["rooms"][number],
  centroid: Vec2,
  door: PlanDoor,
  walls: readonly WallPiece[],
  doors: readonly PlanDoor[],
): GeometryDescription["plaques"][number] {
  const toRoom =
    (centroid[0] - door.center[0]) * door.normal[0] +
    (centroid[1] - door.center[1]) * door.normal[1];
  const out_: Vec2 = toRoom > 0 ? [-door.normal[0], -door.normal[1]] : door.normal;
  const half =
    (walls.find((w) => distanceToSegment(door.center, w.a, w.b) < door.width)?.thickness ?? 0.12) /
    2;
  const plus = flatRun(door, 1, walls, doors);
  const minus = flatRun(door, -1, walls, doors);
  const side = plus >= minus ? 1 : -1;
  const offset = (door.width / 2 + Math.min(0.35, Math.max(plus, minus) / 2)) * side;
  return {
    text: room.label ?? "",
    subtext: room.restricted ? "Closed Area" : room.name,
    position: [
      door.center[0] + door.dir[0] * offset + out_[0] * (half + 0.02),
      1.55,
      door.center[1] + door.dir[1] * offset + out_[1] * (half + 0.02),
    ],
    rotationY: rotationFacing(out_),
    closed: room.restricted,
  };
}

/**
 * Room plaques beside every door into each labeled room (issue #2 feedback 7), outside the room,
 * on the side of the door with the longer flat wall run.
 */
function plaques(
  floor: FloorSpec,
  doors: readonly PlanDoor[],
  walls: readonly WallPiece[],
): GeometryDescription["plaques"] {
  return floor.rooms.flatMap((room) => {
    if (!room.label) return [];
    const polygon = polygonToPlan(floor, room.polygon);
    const centroid = polygonCentroid(polygon);
    return doors
      .filter((d) => edgeDistance(polygon, d.center) < 0.5)
      .map((d) => doorPlaque(room, centroid, d, walls, doors));
  });
}

function edgeDistance(polygon: readonly Vec2[], p: Vec2): number {
  let best = Infinity;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length] ?? a;
    best = Math.min(best, distanceToSegment(p, a, b));
  });
  return best;
}
