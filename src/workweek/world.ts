import {
  isCounterClockwise,
  pixelToPlan,
  reversePolygon,
  planToPixel,
  type BuildingSpec,
  type FloorSpec,
  type ObstacleSpec,
  type Vec2,
} from "../core";
import { PX_PER_M, type FloorPlan } from "../plan";
import {
  FloorModelCache,
  Navigator,
  resolveWorldScale,
  toGameSpec,
  type SpawnPoint,
} from "../world";
import { rotateLocal, type Furnishing } from "./furnish";
import type { CoworkerPlacement, ScenarioFiles, ScenarioProblem } from "./types";

/** Compiled plans put plan (0, 0) this many meters inside the image (src/plan MARGIN_M). */
const MARGIN_M = 2;
/** Half the side of the square a standing coworker blocks. */
export const COWORKER_HALF_M = 0.25;
/** How far from a coworker the player may stand to talk. */
export const COWORKER_REACH_M = 1.4;

/** A furnishing in game meters (after the world scale; footprints keep their native size). */
export interface PlacedFurnishing extends Furnishing {
  /** Footprint center, game meters. */
  readonly position: Vec2;
  /** Approach point, game meters, if the furnishing has one. */
  readonly approach: Vec2 | undefined;
}

/** A coworker in game meters. */
export interface PlacedCoworker {
  readonly placement: CoworkerPlacement;
  readonly position: Vec2;
  /** Facing (radians, plan angle) toward the room's middle. */
  readonly facing: number;
  /** A standable point next to them, if any. */
  readonly approach: Vec2 | undefined;
}

/** The building to play: the compiled plan with furnishing and coworker footprints added. */
export interface ScenarioWorld {
  readonly spec: BuildingSpec;
  readonly furnishings: readonly PlacedFurnishing[];
  readonly coworkers: readonly PlacedCoworker[];
  /** Eligible start computers (canStart workstations with a standable approach). */
  readonly starts: readonly PlacedFurnishing[];
  readonly problems: readonly ScenarioProblem[];
}

const ccw = (poly: Vec2[]): [number, number][] =>
  (isCounterClockwise(poly) ? poly : reversePolygon(poly)).map((p) => [p[0], p[1]]);

const px = (p: Vec2): Vec2 => [(p[0] + MARGIN_M) * PX_PER_M, (p[1] + MARGIN_M) * PX_PER_M];

/** Game meters of a plan-meter point on `floor` (a game-scale floor). */
function toGame(floor: FloorSpec, p: Vec2): Vec2 {
  return pixelToPlan(floor.transform, px(p));
}

function obstacle(id: string, floor: FloorSpec, corners: readonly Vec2[]): ObstacleSpec {
  return {
    id,
    origin: "manual",
    confidence: 1,
    kind: "furnishing",
    polygon: ccw(
      corners.map((c) => {
        const p = planToPixel(floor.transform, c);
        return [p[0], p[1]] as [number, number];
      }),
    ),
  };
}

/** Corners (game meters) of a native-size footprint centered on `center`. */
function gameCorners(f: Furnishing, center: Vec2): Vec2[] {
  const hw = f.size[0] / 2;
  const hd = f.size[1] / 2;
  return (
    [
      [-hw, -hd],
      [hw, -hd],
      [hw, hd],
      [-hw, hd],
    ] as const
  ).map((l) => {
    const o = rotateLocal(l, f.yaw);
    return [center[0] + o[0], center[1] + o[1]] as Vec2;
  });
}

function square(c: Vec2, h: number): Vec2[] {
  return [
    [c[0] - h, c[1] - h],
    [c[0] + h, c[1] - h],
    [c[0] + h, c[1] + h],
    [c[0] - h, c[1] + h],
  ];
}

/**
 * Builds the playable building: compiles nothing itself, but adds every solid furnishing and
 * coworker as an obstacle (kind "furnishing", drawn by the furnishing layer, SCR-033) at the
 * native size, pins the world scale, then checks approaches and reachability from every start
 * computer with the game's own navigation (docs/workweek/content-formats.md).
 */
export function buildScenarioWorld(
  base: BuildingSpec,
  plan: FloorPlan,
  files: ScenarioFiles,
  furnishings: readonly Furnishing[],
): ScenarioWorld {
  const k = resolveWorldScale(base).k;
  const pinned: BuildingSpec = { ...base, worldScale: k };
  const game = toGameSpec(pinned);
  const gameFloor = new Map(game.floors.map((f) => [f.id, f]));
  const placed: PlacedFurnishing[] = [];
  const extra = new Map<string, ObstacleSpec[]>();
  const add = (floorId: string, o: ObstacleSpec): void => {
    extra.set(floorId, [...(extra.get(floorId) ?? []), o]);
  };
  for (const f of furnishings) {
    const floor = gameFloor.get(f.floorId);
    if (!floor) continue;
    const position = toGame(floor, f.center);
    const approach = f.approachOffset
      ? ([position[0] + f.approachOffset[0], position[1] + f.approachOffset[1]] as Vec2)
      : undefined;
    placed.push({ ...f, position, approach });
    if (f.def.solid)
      add(f.floorId, obstacle(`furnishing.${f.id}`, floor, gameCorners(f, position)));
  }
  const coworkers = files.setup.coworkerPlacements.flatMap((c): PlacedCoworker[] => {
    const floor = gameFloor.get(c.floorId);
    if (!floor) return [];
    const position = toGame(floor, [c.at[0], c.at[1]]);
    add(c.floorId, obstacle(`coworker.${c.id}`, floor, square(position, COWORKER_HALF_M)));
    return [{ placement: c, position, facing: facingIntoRoom(plan, c), approach: undefined }];
  });
  const spec: BuildingSpec = {
    ...pinned,
    floors: pinned.floors.map((f) => ({
      ...f,
      obstacles: [...f.obstacles, ...(extra.get(f.id) ?? [])],
    })),
  };
  return checkWorld(spec, files, placed, coworkers);
}

/** Coworkers face their room's center. */
function facingIntoRoom(plan: FloorPlan, c: CoworkerPlacement): number {
  const poly =
    plan.floors.find((f) => f.id === c.floorId)?.spaces.find((s) => s.id === c.spaceId)?.polygon ??
    [];
  const n = Math.max(1, poly.length);
  const cx = poly.reduce((s, p) => s + p[0], 0) / n;
  const cy = poly.reduce((s, p) => s + p[1], 0) / n;
  return Math.atan2(cy - c.at[1], cx - c.at[0]);
}

/** Kinds whose approach the player must reach (refills, restroom, pickups, computers). */
const REACHED_KINDS = new Set(["workstation", "water", "food", "restroom", "pickup"]);

function checkWorld(
  spec: BuildingSpec,
  files: ScenarioFiles,
  placed: readonly PlacedFurnishing[],
  coworkers0: readonly PlacedCoworker[],
): ScenarioWorld {
  const problems: ScenarioProblem[] = [];
  const models = new FloorModelCache(spec, Math.max(3, spec.floors.length));
  const nav = new Map<string, Navigator>();
  const navOf = (floorId: string): Navigator => {
    const found = nav.get(floorId);
    if (found) return found;
    const n = new Navigator(models.get(floorId));
    nav.set(floorId, n);
    return n;
  };
  const layoutFile = files.setup.files.furnishingLayout;
  const furnishings = placed.map((f): PlacedFurnishing => {
    if (!f.approach || !REACHED_KINDS.has(f.def.kind)) return f;
    const ok = navOf(f.floorId).canStand(f.approach);
    if (!ok)
      problems.push({
        file: layoutFile,
        id: f.id,
        message: "Nobody can stand at its approach point.",
      });
    return f;
  });
  const coworkers = coworkers0.map((c) => {
    const approach = coworkerApproach(navOf(c.placement.floorId), c);
    if (!approach)
      problems.push({
        file: "setup.json",
        id: c.placement.id,
        message: "Nobody can stand next to this coworker.",
      });
    return { ...c, approach };
  });
  const starts = furnishings.filter(
    (f) =>
      f.canStart &&
      f.def.kind === "workstation" &&
      f.approach &&
      navOf(f.floorId).canStand(f.approach),
  );
  if (starts.length === 0)
    problems.push({
      file: layoutFile,
      id: undefined,
      message: "No start computer has a standable approach.",
    });
  const targets = reachTargets(spec, files, furnishings, coworkers);
  for (const s of starts) {
    for (const t of targets) {
      if (t.floorId !== s.floorId || !s.approach) continue;
      if (!navOf(s.floorId).find(s.approach, t.at).ok) {
        problems.push({
          file: t.file,
          id: t.id,
          message: `Not reachable from the start computer "${s.id}".`,
        });
      }
    }
  }
  return { spec, furnishings, coworkers, starts, problems };
}

/** Where to stand to talk: about 0.9 m in front of the coworker, else the nearest free spot. */
function coworkerApproach(nav: Navigator, c: PlacedCoworker): Vec2 | undefined {
  for (let k = 0; k < 8; k += 1) {
    const a = c.facing + (k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 4);
    const p: Vec2 = [c.position[0] + Math.cos(a) * 0.9, c.position[1] + Math.sin(a) * 0.9];
    if (nav.canStand(p)) return p;
  }
  return nav.nearestStandable(c.position, COWORKER_REACH_M);
}

interface Target {
  readonly file: string;
  readonly id: string;
  readonly floorId: string;
  readonly at: Vec2;
}

function reachTargets(
  spec: BuildingSpec,
  files: ScenarioFiles,
  furnishings: readonly PlacedFurnishing[],
  coworkers: readonly PlacedCoworker[],
): Target[] {
  const layoutFile = files.setup.files.furnishingLayout;
  const out: Target[] = [];
  for (const f of furnishings)
    if (f.approach && REACHED_KINDS.has(f.def.kind))
      out.push({ file: layoutFile, id: f.id, floorId: f.floorId, at: f.approach });
  for (const c of coworkers)
    if (c.approach)
      out.push({
        file: "setup.json",
        id: c.placement.id,
        floorId: c.placement.floorId,
        at: c.approach,
      });
  const game = toGameSpec(spec);
  for (const r of files.setup.roomBindings) {
    const floor = game.floors.find((f) => f.id === r.floorId);
    const door = floor?.doors.find((d) => d.id === r.entranceConnectionId);
    if (floor && door)
      out.push({
        file: "setup.json",
        id: r.key,
        floorId: r.floorId,
        at: pixelToPlan(floor.transform, door.center),
      });
  }
  return out;
}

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
