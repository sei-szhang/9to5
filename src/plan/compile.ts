import {
  BUILDING_DEFAULTS,
  BUILDING_SCHEMA_VERSION,
  distanceToSegment,
  doorNearWall,
  isCounterClockwise,
  polygonContains,
  reversePolygon,
  type BuildingSpec,
  type DoorSpec,
  type FloorSpec,
  type RoomSpec,
  type RoomType,
  type Vec2,
  type WallSpec,
} from "../core";
import {
  OUTSIDE,
  type Blueprint,
  type PlanConnection,
  type PlanFloor,
  type PlanSpace,
} from "./schema";

/** Compiled buildings use 1 px = 1 cm, so meters × 100 = pixels. */
export const PX_PER_M = 100;
/** Default wall thickness when a wall gives none. */
export const DEFAULT_WALL_THICKNESS_M = 0.15;
/** A door may sit this far from its host wall's centerline. */
export const HOST_WALL_SLACK_M = 0.3;
/** `profileId` stamped on compiled buildings. */
export const BLUEPRINT_PROFILE_ID = "blueprint";

const META = { origin: "manual" as const, confidence: 1 };
/** Empty border around the building, so the game's outside flood starts outside the walls. */
export const MARGIN_M = 2;
type Pt = [number, number];
const px = (p: readonly [number, number]): Pt => [
  (p[0] + MARGIN_M) * PX_PER_M,
  (p[1] + MARGIN_M) * PX_PER_M,
];

/** Options for {@link compileBlueprint}. */
export interface CompileOptions {
  /** ISO time stamped as created/updated (the compiler is pure). */
  readonly now: string;
  /** App version stamped into `generator`. */
  readonly appVersion: string;
}

interface Segment {
  readonly id: string;
  readonly a: Pt;
  readonly b: Pt;
  readonly thicknessPx: number;
  readonly kind: "exterior" | "interior";
}

/** Splits every wall polyline into segments, in pixels. */
function wallSegments(floor: PlanFloor): Segment[] {
  return floor.walls.flatMap((w) =>
    w.points.slice(1).map((p, i) => ({
      id: w.points.length === 2 ? w.id : `${w.id}.${i + 1}`,
      a: px(w.points[i] ?? p),
      b: px(p),
      thicknessPx: (w.thicknessM ?? DEFAULT_WALL_THICKNESS_M) * PX_PER_M,
      kind: w.kind,
    })),
  );
}

/** Wall segments a connection sits on (within the slack of the centerline). */
export function hostSegments<S extends { a: Vec2; b: Vec2 }>(
  segments: readonly S[],
  at: Vec2,
): S[] {
  return segments.filter((s) => distanceToSegment(at, s.a, s.b) <= HOST_WALL_SLACK_M * PX_PER_M);
}

function angleOf(a: Vec2, b: Vec2): number {
  let angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  if (angle < 0) angle += Math.PI;
  return angle >= Math.PI ? 0 : angle;
}

function parallel(a: number, b: number): boolean {
  const d = Math.abs(a - b);
  return Math.min(d, Math.PI - d) < 0.09;
}

/**
 * Walls stay closed across doors, as the importer leaves them (D-074): the game carves each door
 * into its host walls. Host walls are the parallel walls the connection sits on.
 */
function wallsAndDoors(
  plan: Blueprint,
  floor: PlanFloor,
): { walls: WallSpec[]; doors: DoorSpec[] } {
  const segments = wallSegments(floor);
  const doors = floor.connections.map((c) => {
    const at = px(c.at);
    const widthPx = c.width * PX_PER_M;
    const first = hostSegments(segments, at)[0];
    const angle = first ? angleOf(first.a, first.b) : 0;
    const hosts = segments.filter(
      (s) =>
        parallel(angleOf(s.a, s.b), angle) &&
        doorNearWall(
          at,
          widthPx,
          s,
          BUILDING_DEFAULTS.doorHostWallToleranceThicknesses * s.thicknessPx,
        ),
    );
    const elevatorId = c.kind === "elevator-door" ? elevatorOf(plan, floor, c) : undefined;
    return {
      ...toDoor(c, at, widthPx, angle, hosts),
      swingSide: swingInto(floor, c, angle),
      ...(elevatorId !== undefined ? { elevatorId } : {}),
    };
  });
  const walls = segments.map((s) => ({
    ...META,
    id: s.id,
    a: s.a,
    b: s.b,
    thicknessPx: s.thicknessPx,
    kind: s.kind,
  }));
  return { walls, doors };
}

/** The elevator connector whose stop on this floor lies in a space the door connects. */
function elevatorOf(plan: Blueprint, floor: PlanFloor, c: PlanConnection): string | undefined {
  const spaces = floor.spaces.filter((s) => c.connects.includes(s.id));
  return plan.connectors.find(
    (k) =>
      k.kind === "elevator" &&
      k.stops.some(
        (stop) =>
          stop.floor === floor.id && spaces.some((s) => polygonContains(s.polygon, stop.at)),
      ),
  )?.id;
}

/**
 * Doors swing into the room, not into the corridor (issue #2 feedback 9): the side of the wall
 * whose point half a meter off the center lies in the connected `room` space (the first one when
 * both are rooms). Openings do not swing.
 */
function swingInto(floor: PlanFloor, c: PlanConnection, angle: number): 1 | -1 | 0 {
  if (c.kind === "opening") return 0;
  const spaces = c.connects.flatMap((id) => floor.spaces.filter((s) => s.id === id));
  const room = spaces.find((s) => s.kind === "room") ?? spaces[0];
  if (!room) return 1;
  const probe: Vec2 = [c.at[0] - Math.sin(angle) * 0.5, c.at[1] + Math.cos(angle) * 0.5];
  return polygonContains(room.polygon, probe) ? 1 : -1;
}

function toDoor(
  c: PlanConnection,
  at: Pt,
  widthPx: number,
  angle: number,
  hosts: Segment[],
): DoorSpec {
  const single = c.kind === "door" || c.kind === "window-door";
  const kind = single ? "single" : c.kind === "opening" ? "opening" : "double";
  return {
    ...META,
    id: c.id,
    kind,
    center: at,
    widthPx,
    wallAngleRad: angle,
    swingSide: kind === "opening" ? 0 : 1,
    hostWallIds: hosts.map((h) => h.id),
    leadsOutside: c.connects.includes(OUTSIDE),
    ...(c.kind === "window-door" ? { glazed: true } : {}),
  };
}

const KIND_TYPE: Record<PlanSpace["kind"], RoomType> = {
  room: "unknown",
  corridor: "corridor",
  lobby: "lobby",
  open: "open-work",
};

function toRoom(s: PlanSpace): RoomSpec {
  return {
    ...META,
    id: s.id,
    polygon: ccw(s.polygon),
    label: s.label,
    labelSource: "user" as const,
    // The spec's `name` is what a room's sign adds under its label.
    ...(s.description !== undefined ? { name: s.description } : {}),
    type: s.type ?? KIND_TYPE[s.kind],
    bookable: false,
  };
}

function ccw(polygon: readonly (readonly [number, number])[]): Pt[] {
  const poly = polygon.map(px);
  return isCounterClockwise(poly) ? poly : reversePolygon(poly).map((q): Pt => [q[0], q[1]]);
}

function extent(floor: PlanFloor): Vec2 {
  const pts = [...floor.walls.flatMap((w) => w.points), ...floor.spaces.flatMap((s) => s.polygon)];
  const max = (i: 0 | 1): number =>
    Math.max(1, ...pts.map((p) => Math.ceil((p[i] + 2 * MARGIN_M) * PX_PER_M)));
  return [max(0), max(1)];
}

/** Landing kept clear at the stop's end of a stairwell, and the margin around the treads (m). */
const STAIR_LANDING_M = 1.5;
const STAIR_MARGIN_M = 0.3;

/** How much a flight is trimmed at a time until it lies inside its stairwell (m). */
const STAIR_TRIM_M = 0.05;

/** A flight of stairs as `[from, to]` along its run and `[from, to]` across it. */
type Flight = readonly [number, number, number, number];

/**
 * The largest trim of `flight` that stays inside a stairwell of any shape (SCR-2192): a rectangular
 * one keeps it whole; in one with slanted or curved walls it narrows, and ends sooner away from
 * the landing. Nothing is returned where no usable flight fits.
 */
function withinStairwell(
  polygon: readonly (readonly [number, number])[],
  alongX: boolean,
  landingAtHigh: boolean,
  flight: Flight,
): Flight | undefined {
  let [a, b, ca, cb] = flight;
  const corner = (run: number, across: number): [number, number] =>
    alongX ? [run, across] : [across, run];
  const inside = (run: number, across: number): boolean =>
    polygonContains(polygon, corner(run, across));
  while (b - a >= 1 && cb - ca >= 0.8) {
    const lowOut = !inside(a, ca) || !inside(a, cb);
    const highOut = !inside(b, ca) || !inside(b, cb);
    if (!lowOut && !highOut) return [a, b, ca, cb];
    ca += STAIR_TRIM_M;
    cb -= STAIR_TRIM_M;
    // The end far from the landing gives way first; the landing end only if it alone sticks out.
    if (landingAtHigh ? lowOut : highOut) {
      if (landingAtHigh) a += STAIR_TRIM_M;
      else b -= STAIR_TRIM_M;
    } else if (landingAtHigh) b -= STAIR_TRIM_M;
    else a += STAIR_TRIM_M;
  }
  return undefined;
}

function treadsObstacle(
  floor: PlanFloor,
  n: number,
  alongX: boolean,
  [a, b, ca, cb]: Flight,
): FloorSpec["obstacles"][number] {
  const box: [number, number][] = alongX
    ? [
        [a, ca],
        [b, ca],
        [b, cb],
        [a, cb],
      ]
    : [
        [ca, a],
        [cb, a],
        [cb, b],
        [ca, b],
      ];
  return { ...META, id: `${floor.id}-stair-treads-${n}`, kind: "stair-treads", polygon: ccw(box) };
}

/**
 * The stair treads of every stairs connector that has a stop in a space of this floor (SCR-044),
 * drawn like the hallway stairs of the presets: a run of steps along the stairwell's longer side,
 * rising away from the stop, which keeps a clear landing. Where the stairwell has no stairs
 * up or down badge, one is added at the stop (up if the connector reaches a higher floor).
 */
function stairParts(
  plan: Blueprint,
  floor: PlanFloor,
): { treads: FloorSpec["obstacles"]; badges: FloorSpec["pois"] } {
  const treads: FloorSpec["obstacles"] = [];
  const badges: FloorSpec["pois"] = [];
  for (const c of plan.connectors) {
    if (c.kind !== "stairs") continue;
    const stop = c.stops.find((s) => s.floor === floor.id);
    const space = stop && floor.spaces.find((s) => polygonContains(s.polygon, stop.at));
    if (!stop || !space) continue;
    const xs = space.polygon.map((q) => q[0]);
    const ys = space.polygon.map((q) => q[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const alongX = x1 - x0 > y1 - y0;
    const [lo, hi, at] = alongX ? [x0, x1, stop.at[0]] : [y0, y1, stop.at[1]];
    const [clo, chi] = alongX ? [y0, y1] : [x0, x1];
    const landingAtHigh = hi - at <= at - lo;
    const run = hi - lo - STAIR_LANDING_M - STAIR_MARGIN_M;
    // Only a stairwell is filled with treads: a stop on a landing or in a room keeps its floor.
    if (space.type === "stair" && run >= 1 && chi - clo - 2 * STAIR_MARGIN_M >= 0.8) {
      const [a, b] = landingAtHigh
        ? [lo + STAIR_MARGIN_M, lo + STAIR_MARGIN_M + run]
        : [hi - STAIR_MARGIN_M - run, hi - STAIR_MARGIN_M];
      const fitted = withinStairwell(space.polygon, alongX, landingAtHigh, [
        a,
        b,
        clo + STAIR_MARGIN_M,
        chi - STAIR_MARGIN_M,
      ]);
      if (fitted) treads.push(treadsObstacle(floor, treads.length + 1, alongX, fitted));
    }
    const hasBadge = floor.pois.some(
      (p) =>
        (p.kind === "stairs-up" || p.kind === "stairs-down") &&
        polygonContains(space.polygon, p.at),
    );
    if (!hasBadge) {
      const higher = c.stops.some((s) => {
        const level = plan.floors.find((f) => f.id === s.floor)?.level ?? floor.level;
        return level > floor.level;
      });
      badges.push({
        ...META,
        id: `${floor.id}-stairs-badge-${badges.length + 1}`,
        kind: higher ? "stairs-up" : "stairs-down",
        position: px(stop.at),
        roomId: space.id,
      });
    }
  }
  return { treads, badges };
}

function toFloor(plan: Blueprint, floor: PlanFloor, elevationM: number): FloorSpec {
  const { walls, doors } = wallsAndDoors(plan, floor);
  const [w, h] = extent(floor);
  const mpp = 1 / PX_PER_M;
  const stairs = stairParts(plan, floor);
  return {
    id: floor.id,
    name: floor.label,
    ...(floor.description !== undefined ? { description: floor.description } : {}),
    level: floor.level,
    elevationM,
    wallHeightM: floor.wallHeightM ?? plan.building.wallHeightM ?? BUILDING_DEFAULTS.wallHeightM,
    source: { imageHash: `blueprint:${floor.id}`, widthPx: w, heightPx: h },
    transform: { metersPerPixel: mpp, rotationRad: 0, translateM: [-MARGIN_M, -MARGIN_M] },
    scaleEstimate: {
      method: "manual",
      metersPerPixel: mpp,
      confidence: plan.building.scale.estimated ? 0.5 : 1,
      samples: 0,
    },
    walls,
    doors,
    rooms: floor.spaces.map(toRoom),
    pois: [
      ...floor.pois.map((p) => ({
        ...META,
        id: p.id,
        kind: p.kind,
        position: px(p.at),
        ...(p.space !== undefined ? { roomId: p.space } : {}),
      })),
      ...stairs.badges,
    ],
    obstacles: [
      ...stairs.treads,
      ...floor.obstacles.map((o) => ({ ...META, id: o.id, kind: o.kind, polygon: ccw(o.polygon) })),
      ...floor.voids.map((v) => ({
        ...META,
        id: v.id,
        kind: "other" as const,
        polygon: ccw(v.polygon),
      })),
    ],
    bookableAreas: [],
    texts: [],
  };
}

function slug(name: string): string {
  const s = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `plan-${s || "building"}`;
}

/**
 * Compiles a parsed blueprint into a `BuildingSpec` (SCR-028). Deterministic and pure:
 * meters become pixels at 1 cm, wall polylines become segments, connections become doors on
 * their host walls, spaces become rooms, voids become obstacles, starts become spawn and start desks.
 * Validate with {@link validateBlueprint} first; this does not check the plan.
 */
export function compileBlueprint(plan: Blueprint, options: CompileOptions): BuildingSpec {
  const floorToFloorM = plan.building.floorToFloorM ?? BUILDING_DEFAULTS.floorToFloorM;
  const sorted = [...plan.floors].sort((a, b) => a.level - b.level);
  const lowest = sorted[0]?.level ?? 0;
  const starts = plan.starts.map((s) => ({ floorId: s.floor, position: px(s.at) }));
  return {
    schemaVersion: BUILDING_SCHEMA_VERSION,
    id: plan.building.id ?? slug(plan.building.name),
    name: plan.building.name,
    createdAt: options.now,
    updatedAt: options.now,
    generator: { app: "9to5", version: options.appVersion },
    profileId: BLUEPRINT_PROFILE_ID,
    doorWidthM: BUILDING_DEFAULTS.doorWidthM,
    defaults: {
      wallHeightM: plan.building.wallHeightM ?? BUILDING_DEFAULTS.wallHeightM,
      floorToFloorM,
    },
    floors: sorted.map((f) => toFloor(plan, f, f.elevationM ?? (f.level - lowest) * floorToFloorM)),
    connectors: plan.connectors.map((c) => ({
      id: c.id,
      kind: c.kind,
      name: c.name,
      stops: c.stops.map((s) => ({ floorId: s.floor, position: px(s.at) })),
    })),
    markers: {
      ...(starts[0] ? { spawn: starts[0] } : {}),
      startDesks: starts,
      npcHomes: {},
      vendors: [],
      extra: {},
    },
  };
}
