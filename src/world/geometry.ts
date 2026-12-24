import {
  closestPointOnSegment,
  distance,
  polygonContains,
  distanceToSegment,
  polygonCentroid,
  type BuildingSpec,
  type FloorSpec,
  type RoomType,
  type Vec2,
} from "../core";
import type { WorldConfig } from "./config";
import { directionToPlan, lengthToPlan, polygonToPlan, toPlan } from "./plan";
import { triangulate } from "./triangulate";

/** Floor slab materials (doc 07 §4). */
export type FloorMaterial = "base" | "office" | "conference" | "kitchen" | "restroom";

/** Box batches drawn with instancing. */
export type BoxKind =
  | "lintel"
  | "elevator-frame"
  | "elevator-panel"
  | "column"
  | "shaft"
  | "stair"
  /** Treads that descend from the landing (stairs down, D-106). */
  | "stair-down";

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
  /**
   * Whether each end is drawn extended by half the thickness so pieces meet at corners. Ends at a
   * door gap are not, or they would overlap the lintel and z-fight (SCR-031).
   */
  readonly extendA: boolean;
  readonly extendB: boolean;
  /**
   * Rooms the two faces look into: `[0]` on the left of a → b (the box's local +z face), `[1]` on
   * the right. Undefined for outside or unknown. Work Week finishes color each face (SCR-033).
   */
  readonly sides: readonly [string | undefined, string | undefined];
}

/** Triangulated plan polygon (x, z pairs) with triangle indices. */
export interface PlanMesh {
  readonly positions: Float32Array;
  readonly indices: Uint32Array;
}

/**
 * A door that opens and closes by itself (SCR-031, SCR-034): ordinary hinged doors. Elevator doors
 * are static open assemblies (SCR-037).
 */
export interface DynamicDoor {
  readonly door: PlanDoor;
  readonly kind: "hinged";
  /** Rooms on either side (ids), for hiding the contents of closed rooms. */
  readonly roomIds: readonly string[];
}

/** Size of a room sign (m). */
export const PLAQUE_SIZE_M = { width: 0.64, height: 0.36 } as const;

/**
 * What a room's name adds to its label: "West office 101" labeled "101" is "West office", and a
 * name that only repeats the label is nothing (SCR-1691).
 */
export function otherName(label: string | undefined, name: string | undefined): string | undefined {
  if (name === undefined || label === undefined) return name;
  const words = (s: string) => s.trim().toLowerCase().split(/\s+/);
  const drop = words(label);
  const all = name.trim().split(/\s+/);
  const at = words(name).findIndex((_, i, w) => drop.every((d, k) => w[i + k] === d));
  if (at >= 0) all.splice(at, drop.length);
  return all.join(" ") || undefined;
}

/** A room in one line: "101 · West office", or just "Kitchen" (SCR-1691). */
export function roomLine(label: string | undefined, name: string | undefined): string {
  return [label, otherName(label, name)].filter(Boolean).join(" · ");
}

/** Plain-data description of a floor's static geometry (doc 07 §2). No Three.js types. */
export interface GeometryDescription {
  readonly slabs: readonly (PlanMesh & {
    readonly material: FloorMaterial;
    readonly roomId: string;
    /** A closed room (not a corridor, lobby or open area): its contents hide while it is shut. */
    readonly enclosed: boolean;
    /** The floor seen through the room's window doors while it is shut (SCR-1131). */
    readonly views: readonly (readonly Vec2[])[];
  })[];
  readonly walls: readonly WallPiece[];
  readonly boxes: readonly { readonly kind: BoxKind; readonly instances: readonly BoxInstance[] }[];
  readonly props: readonly {
    readonly kind: PropKind;
    readonly position: Vec2;
    readonly rotationY: number;
    readonly roomId: string | undefined;
  }[];
  readonly doors: readonly DynamicDoor[];
  readonly plaques: readonly {
    readonly text: string;
    readonly subtext: string | undefined;
    readonly position: Vec3;
    readonly rotationY: number;
  }[];
  readonly decals: readonly PlanMesh[];
}

/** Room types that can be open areas, whose contents then always show (SCR-031, SCR-890). */
export const OPEN_TYPES: ReadonlySet<RoomType> = new Set(["corridor", "lobby", "open-work"]);

/** An open side at least this long keeps an open area's contents in view. */
const OPEN_SIDE_M = 0.75;
const EDGE_STEP_M = 0.25;

/**
 * Whether a room's contents hide while its doors are shut. A corridor's never do. A lobby or open
 * work area is open only where part of its outline has neither a wall nor a door, such as an open
 * passage; with walls and doors all around it hides like any other room.
 */
function isEnclosed(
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
function windowViews(room: readonly Vec2[], doors: readonly PlanDoor[]): Vec2[][] {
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
function sideRooms(
  d: PlanDoor,
  rooms: readonly { id: string; polygon: readonly Vec2[] }[],
): string[] {
  return [1, -1].flatMap((s) => {
    const probe: Vec2 = [d.center[0] + d.normal[0] * s * 0.5, d.center[1] + d.normal[1] * s * 0.5];
    const room = rooms.find((r) => polygonContains(r.polygon, probe));
    return room ? [room.id] : [];
  });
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
  const doors = floor.doors.map((d) => planDoor(floor, d));
  const rooms = floor.rooms.map((r) => ({ id: r.id, polygon: polygonToPlan(floor, r.polygon) }));
  const walls = wallPieces(floor, doors, config, rooms);
  return {
    slabs: floor.rooms.map((r, i) => {
      const polygon = rooms[i]?.polygon ?? [];
      const enclosed = isEnclosed(r.type, polygon, doors, walls);
      return {
        material: MATERIAL_BY_TYPE[r.type] ?? "base",
        roomId: r.id,
        enclosed,
        views: enclosed ? windowViews(polygon, doors) : [],
        ...planMesh(polygon),
      };
    }),
    walls,
    boxes: [
      // No lintel over open passages (issue #2 feedback 4): it hid the view between open areas.
      {
        kind: "lintel",
        instances: doors.filter((d) => d.kind !== "opening").map((d) => lintel(d, floor, config)),
      },
      {
        kind: "elevator-frame",
        instances: doors
          .filter((d) => d.elevatorId !== undefined)
          .flatMap((d) => elevatorFrame(d, floor, config)),
      },
      {
        // Static elevator doors (SCR-037): panels parked open in the jambs, never animated.
        kind: "elevator-panel",
        instances: doors
          .filter((d) => d.elevatorId !== undefined)
          .flatMap((d) => elevatorPanels(d, config, 1)),
      },
      ...obstacleBoxes(spec, floor, config),
    ],
    props: props(spec, floor, walls, rooms),
    doors: doors
      .filter((d) => d.kind !== "opening" && d.elevatorId === undefined)
      .map((d) => ({
        door: d,
        kind: "hinged" as const,
        roomIds: sideRooms(d, rooms),
      })),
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
  /** Elevator connector of the car this door opens into (SCR-030). */
  readonly elevatorId: string | undefined;
  /** Has a window in its leaf (SCR-974). */
  readonly glazed: boolean;
}

/** Converts a door to plan meters. */
export function planDoor(floor: FloorSpec, d: FloorSpec["doors"][number]): PlanDoor {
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
    elevatorId: d.elevatorId,
    glazed: d.glazed === true,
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

/** Splits every wall at the gaps of the doors it hosts (doc 07 §2). */
export function wallPieces(
  floor: FloorSpec,
  doors: readonly PlanDoor[],
  config: WorldConfig,
  rooms: readonly { id: string; polygon: readonly Vec2[] }[] = [],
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
        const pa: Vec2 = [a[0] + u[0] * start, a[1] + u[1] * start];
        const pb: Vec2 = [a[0] + u[0] * end, a[1] + u[1] * end];
        pieces.push({
          a: pa,
          b: pb,
          sides: faceRooms(pa, pb, u, thickness, rooms),
          thickness,
          height: floor.wallHeightM,
          exterior: wall.kind === "exterior",
          extendA: start <= 1e-9,
          extendB: end >= len - 1e-9,
        });
      }
      start = Math.max(start, hi);
    }
  }
  return pieces;
}

/** Rooms just off each face of a wall piece: left of a → b first (see `WallPiece.sides`). */
function faceRooms(
  a: Vec2,
  b: Vec2,
  u: Vec2,
  thickness: number,
  rooms: readonly { id: string; polygon: readonly Vec2[] }[],
): [string | undefined, string | undefined] {
  const mid: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const off = thickness / 2 + 0.15;
  const probe = (s: number): string | undefined => {
    const p: Vec2 = [mid[0] - u[1] * off * s, mid[1] + u[0] * off * s];
    return rooms.find((r) => polygonContains(r.polygon, p))?.id;
  };
  return [probe(1), probe(-1)];
}

function hostThickness(floor: FloorSpec, d: PlanDoor, config: WorldConfig): number {
  const host = floor.walls.find((w) => d.hostWallIds.includes(w.id));
  return host
    ? wallThickness(floor, host.thicknessPx, host.kind === "exterior", config)
    : config.minWallM;
}

/** Lintel over a door gap, a hair narrower and thinner than the gap and wall so no faces z-fight. */
function lintel(d: PlanDoor, floor: FloorSpec, config: WorldConfig): BoxInstance {
  const height = Math.max(floor.wallHeightM - config.lintelBottomM - 0.002, 0.05);
  return {
    position: [d.center[0], config.lintelBottomM, d.center[1]],
    size: [d.width - 0.004, height, hostThickness(floor, d, config) - 0.006],
    rotationY: rotationForDirection(d.dir),
  };
}

/** Elevator assembly frame: two jamb posts and a header band, standing proud of the wall. */
function elevatorFrame(d: PlanDoor, floor: FloorSpec, config: WorldConfig): BoxInstance[] {
  const rotationY = rotationForDirection(d.dir);
  const depth = hostThickness(floor, d, config) + 0.06;
  const h = config.lintelBottomM;
  const post = (t: number): BoxInstance => ({
    position: [d.center[0] + d.dir[0] * t, 0, d.center[1] + d.dir[1] * t],
    size: [0.1, h + 0.12, depth],
    rotationY,
  });
  const half = d.width / 2 + 0.05;
  return [
    post(-half),
    post(half),
    {
      position: [d.center[0], h, d.center[1]],
      size: [d.width + 0.2, 0.12, depth],
      rotationY,
    },
  ];
}

/**
 * Elevator car door panels (SCR-031): two panels in the wall plane that slide apart into the
 * jambs as `open` goes 0 → 1.
 */
export function elevatorPanels(d: PlanDoor, config: WorldConfig, open: number): BoxInstance[] {
  const rotationY = rotationForDirection(d.dir);
  const w = d.width / 2;
  const shift = (w / 2) * (1 + Math.min(1, Math.max(0, open)) * 0.9);
  return [-1, 1].map((s) => ({
    position: [d.center[0] + d.dir[0] * shift * s, 0, d.center[1] + d.dir[1] * shift * s],
    size: [w, config.lintelBottomM - 0.01, 0.05],
    rotationY,
  }));
}

/** Hinged door leaves opened by `open` (0 closed … 1 fully open) toward the swing side. */
export function hingedLeaves(d: PlanDoor, config: WorldConfig, open: number): BoxInstance[] {
  return leaves(d, config, config.doorOpenRad * Math.min(1, Math.max(0, open)));
}

/** Height of a door knob's center, and its distance in from the leaf's free edge (m). */
const KNOB_HEIGHT_M = 1;
const KNOB_INSET_M = 0.09;

/**
 * Where each leaf's knobs sit (SCR-1690): near the free edge, away from the hinge, turning with
 * the leaf. One per leaf, standing for the knob on each of its two faces.
 */
export function doorKnobs(d: PlanDoor, config: WorldConfig, open: number): BoxInstance[] {
  return hingedLeaves(d, config, open).map((leaf) => {
    // A leaf's length runs from its hinge toward its free edge.
    const along = leaf.size[0] / 2 - KNOB_INSET_M;
    return {
      position: [
        leaf.position[0] + Math.cos(leaf.rotationY) * along,
        KNOB_HEIGHT_M,
        leaf.position[2] - Math.sin(leaf.rotationY) * along,
      ],
      size: [1, 1, 1],
      rotationY: leaf.rotationY,
    };
  });
}

/** The window of a glazed leaf: its bottom and top (m) and the width of the stiles beside it. */
const GLASS_BOTTOM_M = 0.95;
const GLASS_TOP_M = 1.85;
const STILE_M = 0.16;

/**
 * A glazed door leaf (SCR-974) cut into the solid frame (bottom panel, two stiles, top rail) and
 * the pane, swung like any hinged door.
 */
export function glazedParts(
  d: PlanDoor,
  config: WorldConfig,
  open: number,
): { frame: BoxInstance[]; glass: BoxInstance[] } {
  const frame: BoxInstance[] = [];
  const glass: BoxInstance[] = [];
  const top = config.doorLeafHeightM;
  for (const leaf of hingedLeaves(d, config, open)) {
    const [length, , thickness] = leaf.size;
    const dx = Math.cos(leaf.rotationY);
    const dz = -Math.sin(leaf.rotationY);
    const part = (along: number, y: number, w: number, h: number, t: number): BoxInstance => ({
      position: [leaf.position[0] + dx * along, y, leaf.position[2] + dz * along],
      size: [w, h, t],
      rotationY: leaf.rotationY,
    });
    const stile = Math.min(STILE_M, length / 4);
    const pane = length - 2 * stile;
    frame.push(
      part(0, 0, length, GLASS_BOTTOM_M, thickness),
      part(-(length - stile) / 2, GLASS_BOTTOM_M, stile, GLASS_TOP_M - GLASS_BOTTOM_M, thickness),
      part((length - stile) / 2, GLASS_BOTTOM_M, stile, GLASS_TOP_M - GLASS_BOTTOM_M, thickness),
      part(0, GLASS_TOP_M, length, top - GLASS_TOP_M, thickness),
    );
    glass.push(part(0, GLASS_BOTTOM_M, pane, GLASS_TOP_M - GLASS_BOTTOM_M, thickness / 3));
  }
  return { frame, glass };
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

function obstacleBoxes(
  spec: BuildingSpec,
  floor: FloorSpec,
  config: WorldConfig,
): { kind: BoxKind; instances: BoxInstance[] }[] {
  const columns: BoxInstance[] = [];
  const shafts: BoxInstance[] = [];
  const stairs: BoxInstance[] = [];
  const stairsDown: BoxInstance[] = [];
  for (const o of floor.obstacles) {
    // Furnishing footprints are drawn by the furnishing layer (SCR-033).
    if (o.kind === "furnishing") continue;
    const poly = polygonToPlan(floor, o.polygon);
    const xs = poly.map((p) => p[0]);
    const zs = poly.map((p) => p[1]);
    const min: Vec2 = [Math.min(...xs), Math.min(...zs)];
    const max: Vec2 = [Math.max(...xs), Math.max(...zs)];
    if (o.kind === "stair-treads") {
      const kind = stairKindAt(spec, floor, [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2]);
      const parts = stairSteps(floor, min, max, config, kind);
      stairs.push(...parts.up);
      stairsDown.push(...parts.down);
    } else {
      const box: BoxInstance = {
        position: [(min[0] + max[0]) / 2, 0, (min[1] + max[1]) / 2],
        // Just under the walls, so their tops never share a plane and flicker.
        size: [max[0] - min[0], floor.wallHeightM - 0.004, max[1] - min[1]],
        rotationY: 0,
      };
      (o.kind === "shaft" ? shafts : columns).push(box);
    }
  }
  return [
    { kind: "column", instances: columns },
    { kind: "shaft", instances: shafts },
    { kind: "stair", instances: stairs },
    { kind: "stair-down", instances: stairsDown },
  ];
}

/** Which way a flight of stairs leads from a floor (D-106). */
export type StairKind = "up" | "down" | "both";

/**
 * How a stairwell connects from `level`, given the levels of all its stops: up when it only
 * reaches higher floors, down when it only reaches lower ones, both when it reaches both.
 * A stairwell that reaches nothing else counts as up.
 */
export function stairKind(level: number, stopLevels: readonly number[]): StairKind {
  const up = stopLevels.some((l) => l > level);
  const down = stopLevels.some((l) => l < level);
  return up && down ? "both" : down ? "down" : "up";
}

/** The stair kind of the stairs connector whose stop on `floor` is nearest `center` (plan m). */
function stairKindAt(spec: BuildingSpec, floor: FloorSpec, center: Vec2): StairKind {
  let best: { kind: StairKind; d: number } | undefined;
  for (const c of spec.connectors) {
    if (c.kind !== "stairs") continue;
    const stop = c.stops.find((s) => s.floorId === floor.id);
    if (!stop) continue;
    const d = distance(toPlan(floor, stop.position), center);
    if (best && best.d <= d) continue;
    const levels = c.stops.map(
      (s) => spec.floors.find((f) => f.id === s.floorId)?.level ?? floor.level,
    );
    best = { kind: stairKind(floor.level, levels), d };
  }
  return best?.kind ?? "up";
}

/**
 * A stepped block rising away from the nearest stairs badge (the landing at the stairwell door).
 * The run lies along the axis in which the badge sits outside the block; without a badge outside
 * (hallway presets) it follows the long axis.
 */
function stairSteps(
  floor: FloorSpec,
  min: Vec2,
  max: Vec2,
  config: WorldConfig,
  kind: StairKind,
): { up: BoxInstance[]; down: BoxInstance[] } {
  const center: Vec2 = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2];
  const { alongX, away } = stairRun(floor, min, max);
  const n = config.stairSteps;
  const length = alongX ? max[0] - min[0] : max[1] - min[1];
  const fullDepth = alongX ? max[1] - min[1] : max[0] - min[0];
  const maxHeight = 1.2;
  // Up: steps climb away from the landing. Down: they fall away from it. Both: two lanes side
  // by side, the up flight on the low side of the stairwell and the down flight on the other.
  const lanes: { dir: "up" | "down"; offset: number; depth: number }[] =
    kind === "both"
      ? [
          { dir: "up", offset: -fullDepth / 4, depth: fullDepth / 2 },
          { dir: "down", offset: fullDepth / 4, depth: fullDepth / 2 },
        ]
      : [{ dir: kind, offset: 0, depth: fullDepth }];
  const out = { up: [] as BoxInstance[], down: [] as BoxInstance[] };
  for (const lane of lanes) {
    for (let i = 0; i < n; i += 1) {
      // `i` counts steps away from the landing; `k` is the step's slot along the run.
      const t = ((away ? i : n - 1 - i) + 0.5) / n;
      const h = (lane.dir === "up" ? i + 1 : n - i) / n;
      const across = (alongX ? center[1] : center[0]) + lane.offset;
      out[lane.dir].push({
        position: alongX ? [min[0] + t * length, 0, across] : [across, 0, min[1] + t * length],
        size: alongX
          ? [length / n, h * maxHeight, lane.depth]
          : [lane.depth, h * maxHeight, length / n],
        rotationY: 0,
      });
    }
  }
  return out;
}

/**
 * The axis a stair block runs along and whether the landing is at its low end: the stairs badge
 * nearest the block lies outside it along the run; without one the long axis is used.
 */
function stairRun(floor: FloorSpec, min: Vec2, max: Vec2): { alongX: boolean; away: boolean } {
  const center: Vec2 = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2];
  const badges = floor.pois.filter((p) => p.kind === "stairs-up" || p.kind === "stairs-down");
  const nearest = badges
    .map((p) => toPlan(floor, p.position))
    .sort((p, q) => distance(p, center) - distance(q, center))[0];
  let alongX = max[0] - min[0] >= max[1] - min[1];
  if (nearest) {
    const outX = Math.max(min[0] - nearest[0], nearest[0] - max[0], 0);
    const outY = Math.max(min[1] - nearest[1], nearest[1] - max[1], 0);
    if (outX > outY) alongX = true;
    else if (outY > outX) alongX = false;
  }
  const away = nearest ? (alongX ? nearest[0] < center[0] : nearest[1] < center[1]) : true;
  return { alongX, away };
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

/**
 * Props: only the session's computer station and legacy vendor markers. POIs are map markers
 * only, never 3D objects (SCR-031); physical furnishings come from an authored layout.
 */
function props(
  spec: BuildingSpec,
  floor: FloorSpec,
  walls: readonly WallPiece[],
  rooms: readonly { id: string; polygon: readonly Vec2[] }[],
): GeometryDescription["props"] {
  const out: GeometryDescription["props"][number][] = [];
  const place = (kind: PropKind, position: Vec2): void => {
    out.push({
      kind,
      position,
      rotationY: rotationFacing(awayFromNearestWall(position, walls)),
      roomId: rooms.find((r) => polygonContains(r.polygon, position))?.id,
    });
  };
  for (const poi of floor.pois)
    if (isStationPoi(poi.id)) place("computer", toPlan(floor, poi.position));
  for (const v of spec.markers.vendors)
    if (v.floorId === floor.id) place(v.kind, toPlan(floor, v.position));
  return out;
}

/** Plaque size on the wall (matches the rendered plaque) and its clearance from ends and joints. */
const PLAQUE_HALF_M = PLAQUE_SIZE_M.width / 2;
const PLAQUE_CLEAR_M = 0.08;

/**
 * Where a plaque centered `t` along the door line (from the door center) fits entirely on one
 * flat wall piece (SCR-031): the piece is collinear with the door, the plaque keeps clear of the
 * piece's ends (door gaps and corners) and of any wall joining its face on the `out` side.
 */
function plaqueFits(
  door: PlanDoor,
  t: number,
  out: Vec2,
  walls: readonly WallPiece[],
): WallPiece | undefined {
  const at = (s: number): Vec2 => [
    door.center[0] + door.dir[0] * s,
    door.center[1] + door.dir[1] * s,
  ];
  const host = walls.find((w) => {
    const along = (p: Vec2) =>
      (p[0] - door.center[0]) * door.dir[0] + (p[1] - door.center[1]) * door.dir[1];
    const off = (p: Vec2) =>
      Math.abs((p[0] - door.center[0]) * door.normal[0] + (p[1] - door.center[1]) * door.normal[1]);
    if (off(w.a) > 0.05 || off(w.b) > 0.05) return false;
    const lo = Math.min(along(w.a), along(w.b)) + w.thickness / 2 + PLAQUE_CLEAR_M;
    const hi = Math.max(along(w.a), along(w.b)) - w.thickness / 2 - PLAQUE_CLEAR_M;
    return t - PLAQUE_HALF_M >= lo && t + PLAQUE_HALF_M <= hi;
  });
  if (!host) return undefined;
  const face = host.thickness / 2 + 0.05;
  for (
    let s = t - PLAQUE_HALF_M - PLAQUE_CLEAR_M;
    s <= t + PLAQUE_HALF_M + PLAQUE_CLEAR_M;
    s += 0.05
  ) {
    const p = at(s);
    const q: Vec2 = [p[0] + out[0] * face, p[1] + out[1] * face];
    if (walls.some((w) => w !== host && distanceToSegment(q, w.a, w.b) < w.thickness / 2 + 0.01))
      return undefined;
  }
  return host;
}

/**
 * One plaque for a door into a room: outside the room, on the nearest stretch beside the door
 * where it fits on a single flat wall piece, clear of doors, gaps and corners (SCR-031).
 * Undefined when no wall beside the door has room for it.
 */
function doorPlaque(
  room: FloorSpec["rooms"][number],
  centroid: Vec2,
  door: PlanDoor,
  walls: readonly WallPiece[],
): GeometryDescription["plaques"][number] | undefined {
  const toRoom =
    (centroid[0] - door.center[0]) * door.normal[0] +
    (centroid[1] - door.center[1]) * door.normal[1];
  const out_: Vec2 = toRoom > 0 ? [-door.normal[0], -door.normal[1]] : door.normal;
  for (let d = door.width / 2 + PLAQUE_HALF_M + PLAQUE_CLEAR_M; d <= 4; d += 0.05)
    for (const side of [1, -1]) {
      const t = d * side;
      const host = plaqueFits(door, t, out_, walls);
      if (!host) continue;
      const half = host.thickness / 2;
      return {
        text: room.label ?? "",
        subtext: otherName(room.label, room.name),
        position: [
          door.center[0] + door.dir[0] * t + out_[0] * (half + 0.02),
          1.55,
          door.center[1] + door.dir[1] * t + out_[1] * (half + 0.02),
        ],
        rotationY: rotationFacing(out_),
      };
    }
  return undefined;
}

/**
 * Room plaques beside every door into each labeled room (issue #2 feedback 7), outside the room,
 * each on one flat wall piece (SCR-031).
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
    const byDoor = doors
      .filter((d) => edgeDistance(polygon, d.center) < 0.5)
      .flatMap((d) => {
        const plaque = doorPlaque(room, centroid, d, walls);
        return plaque ? [plaque] : [];
      });
    if (byDoor.length > 0) return byDoor;
    // No door (an alcove or open bay): label the nearest flat wall inside the room instead.
    const inside = alcovePlaque(room, polygon, centroid, walls);
    return inside ? [inside] : [];
  });
}

/**
 * Plaque for a room without a usable door (an alcove or opening): on the flat wall piece along the
 * room's edge that is nearest the room's center, facing into the room, clear of piece ends and
 * of walls joining its face.
 */
function alcovePlaque(
  room: FloorSpec["rooms"][number],
  polygon: readonly Vec2[],
  centroid: Vec2,
  walls: readonly WallPiece[],
): GeometryDescription["plaques"][number] | undefined {
  let best: { pos: Vec2; normal: Vec2; half: number; d: number } | undefined;
  for (const w of walls) {
    if (edgeDistance(polygon, w.a) > 0.2 || edgeDistance(polygon, w.b) > 0.2) continue;
    const len = distance(w.a, w.b);
    const dir: Vec2 = [(w.b[0] - w.a[0]) / len, (w.b[1] - w.a[1]) / len];
    let normal: Vec2 = [-dir[1], dir[0]];
    const mid: Vec2 = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
    if ((centroid[0] - mid[0]) * normal[0] + (centroid[1] - mid[1]) * normal[1] < 0)
      normal = [-normal[0], -normal[1]];
    const lo = w.thickness / 2 + PLAQUE_CLEAR_M + PLAQUE_HALF_M;
    const hi = len - lo;
    if (hi < lo) continue;
    const ideal = (centroid[0] - w.a[0]) * dir[0] + (centroid[1] - w.a[1]) * dir[1];
    const t0 = Math.min(Math.max(ideal, lo), hi);
    const face = w.thickness / 2 + 0.05;
    const fits = (t: number): boolean =>
      [-1, -0.5, 0, 0.5, 1].every((f) => {
        const s = t + f * (PLAQUE_HALF_M + PLAQUE_CLEAR_M);
        const q: Vec2 = [
          w.a[0] + dir[0] * s + normal[0] * face,
          w.a[1] + dir[1] * s + normal[1] * face,
        ];
        return !walls.some(
          (o) => o !== w && distanceToSegment(q, o.a, o.b) < o.thickness / 2 + 0.01,
        );
      });
    // Closest fitting spot to the room's center along this piece.
    for (let k = 0; k <= (hi - lo) / 0.05 + 1; k++) {
      const t = [t0 + k * 0.05, t0 - k * 0.05].find((c) => c >= lo && c <= hi && fits(c));
      if (t === undefined) continue;
      const pos: Vec2 = [w.a[0] + dir[0] * t, w.a[1] + dir[1] * t];
      const d = distance(pos, centroid);
      if (!best || d < best.d) best = { pos, normal, half: w.thickness / 2, d };
      break;
    }
  }
  if (!best) return undefined;
  return {
    text: room.label ?? "",
    subtext: otherName(room.label, room.name),
    position: [
      best.pos[0] + best.normal[0] * (best.half + 0.02),
      1.55,
      best.pos[1] + best.normal[1] * (best.half + 0.02),
    ],
    rotationY: rotationFacing(best.normal),
  };
}

function edgeDistance(polygon: readonly Vec2[], p: Vec2): number {
  let best = Infinity;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length] ?? a;
    best = Math.min(best, distanceToSegment(p, a, b));
  });
  return best;
}
