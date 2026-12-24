import {
  isCounterClockwise,
  pixelToPlan,
  polygonContains,
  reversePolygon,
  planToPixel,
  type BuildingSpec,
  type FloorSpec,
  type ObstacleSpec,
  type Vec2,
} from "../core";
import type { Blueprint } from "../plan";
import {
  FloorModelCache,
  Navigator,
  resolveWorldScale,
  toGameSpec,
  type FloorModel,
  type SpawnPoint,
  placePictures,
  placeWindows,
  type WindowConfig,
} from "../world";
import { toGame } from "./world-frame";
import { collectiblesOf, collectibleSpot } from "./collectibles";
import { rotateLocal, type Furnishing } from "./furnish";
import type { NpcPlacement, WorldFiles, WorldProblem } from "./types";
import { leadsTo, walkRooms } from "./walk-route";
import { WALK_CONFIG } from "./walk-config";

/** Half the side of the square a standing NPC blocks. */
export const NPC_HALF_M = 0.25;
/** How far from an NPC the player may stand to talk. */
export const NPC_REACH_M = 1.4;

/** A furnishing in game meters (after the world scale; footprints keep their native size). */
export interface PlacedFurnishing extends Furnishing {
  /** Footprint center, game meters. */
  readonly position: Vec2;
  /** Approach point, game meters, if the furnishing has one. */
  readonly approach: Vec2 | undefined;
}

/** An NPC in game meters. */
export interface PlacedNpc {
  readonly placement: NpcPlacement;
  readonly position: Vec2;
  /** Facing (radians, plan angle) toward the room's middle. */
  readonly facing: number;
  /** A standable point next to them, if any. */
  readonly approach: Vec2 | undefined;
}

/** The building to play: the compiled plan with furnishing and NPC footprints added. */
export interface BuiltOffice {
  readonly spec: BuildingSpec;
  readonly furnishings: readonly PlacedFurnishing[];
  readonly npcs: readonly PlacedNpc[];
  /** Eligible start computers (canStart workstations with a standable approach). */
  readonly starts: readonly PlacedFurnishing[];
  readonly problems: readonly WorldProblem[];
  /** Floor models the checks built, for the play session to reuse (SCR-040). */
  readonly models: FloorModelCache;
  /** Floors not checked yet (a lazy load checks only the start computers' floors). */
  readonly deferred: readonly string[];
  /** Runs (once) and returns the checks of a floor, e.g. on its first visit. */
  readonly checkFloor: (floorId: string) => readonly WorldProblem[];
}

const ccw = (poly: Vec2[]): [number, number][] =>
  (isCounterClockwise(poly) ? poly : reversePolygon(poly)).map((p) => [p[0], p[1]]);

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
 * NPC as an obstacle (kind "furnishing", drawn by the furnishing layer, SCR-033) at the
 * native size, pins the world scale, then checks approaches and reachability from every start
 * computer with the game's own navigation (docs/spec/04-world-format.md).
 */
export function buildOffice(
  base: BuildingSpec,
  plan: Blueprint,
  files: WorldFiles,
  furnishings: readonly Furnishing[],
  options: {
    /** Check only the start computers' floors now; the rest on demand (Play, SCR-040). */
    readonly lazy?: boolean | undefined;
    /** No start computer is fine: the run starts at the blueprint's start point (SCR-1671). */
    readonly computerOptional?: boolean;
  } = {},
): BuiltOffice {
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
  const npcs = files.setup.npcPlacements.flatMap((c): PlacedNpc[] => {
    const floor = gameFloor.get(c.floorId);
    if (!floor) return [];
    const position = toGame(floor, [c.at[0], c.at[1]]);
    // A walker leaves their spot, so only NPCs who stay put block the floor (SCR-110).
    if (!c.walk && !c.wander)
      add(c.floorId, obstacle(`npc.${c.id}`, floor, square(position, NPC_HALF_M)));
    return [{ placement: c, position, facing: facingIntoRoom(plan, c), approach: undefined }];
  });
  const spec: BuildingSpec = {
    ...pinned,
    floors: pinned.floors.map((f) => ({
      ...f,
      obstacles: [...f.obstacles, ...(extra.get(f.id) ?? [])],
    })),
  };
  return checkWorld(spec, files, placed, npcs, {
    lazy: options.lazy ?? false,
    computerOptional: options.computerOptional ?? false,
  });
}

/** NPCs face their room's center. */
function facingIntoRoom(plan: Blueprint, c: NpcPlacement): number {
  const poly =
    plan.floors.find((f) => f.id === c.floorId)?.spaces.find((s) => s.id === c.spaceId)?.polygon ??
    [];
  const n = Math.max(1, poly.length);
  const cx = poly.reduce((s, p) => s + p[0], 0) / n;
  const cy = poly.reduce((s, p) => s + p[1], 0) / n;
  return Math.atan2(cy - c.at[1], cx - c.at[0]);
}

/** Kinds whose approach the player must reach (pickups, computers). */
const REACHED_KINDS = new Set(["workstation", "pickup"]);

/** The start candidates: workstations that may start the run and have an approach. */
const isStartCandidate = (f: PlacedFurnishing): boolean =>
  f.canStart && f.def.kind === "workstation" && f.approach !== undefined;

/** The blueprint's start point, when it is on `floorId`. */
function entryPoint(spec: BuildingSpec, floorId: string): Vec2 | undefined {
  const marker = spec.markers.spawn;
  if (marker?.floorId !== floorId) return undefined;
  const floor = toGameSpec(spec).floors.find((f) => f.id === floorId);
  return floor && pixelToPlan(floor.transform, marker.position);
}

/** What the checks of one floor found. */
interface FloorCheck {
  readonly problems: readonly WorldProblem[];
  /** NPCs of the floor with their approach, by placement id. */
  readonly npcs: ReadonlyMap<string, PlacedNpc>;
  readonly starts: readonly PlacedFurnishing[];
}

function checkWorld(
  spec: BuildingSpec,
  files: WorldFiles,
  placed: readonly PlacedFurnishing[],
  npcs0: readonly PlacedNpc[],
  options: { readonly lazy: boolean; readonly computerOptional: boolean },
): BuiltOffice {
  const models = new FloorModelCache(spec);
  const checked = new Map<string, FloorCheck>();
  const check = (floorId: string): FloorCheck => {
    const found = checked.get(floorId);
    if (found) return found;
    const result = checkFloor(spec, files, placed, npcs0, floorId, models);
    checked.set(floorId, result);
    return result;
  };
  // Floors with anything to check, in building order.
  const busy = new Set<string>([
    ...placed.map((f) => f.floorId),
    ...npcs0.map((c) => c.placement.floorId),
    ...npcs0.flatMap((c) =>
      c.placement.walk
        ? walkRooms(c.placement.walk, c.placement.floorId).map((r) => r.floorId)
        : [],
    ),
    ...files.setup.roomBindings.map((r) => r.floorId),
    ...(files.finishes?.windows ?? []).map((w) => w.floorId),
    ...(files.pictures?.pictures ?? []).map((p) => p.floorId),
  ]);
  const startFloors = new Set(placed.filter(isStartCandidate).map((f) => f.floorId));
  const entry = startFloors.size === 0 ? spec.markers.spawn?.floorId : undefined;
  if (entry !== undefined) startFloors.add(entry);
  const floors = spec.floors.map((f) => f.id).filter((id) => busy.has(id));
  // In Play only the start computers' floors are built now; the rest wait for a visit (SCR-040).
  const now = options.lazy ? floors.filter((id) => startFloors.has(id)) : floors;
  const results = now.map(check);
  const problems = results.flatMap((r) => r.problems);
  const starts = results.flatMap((r) => r.starts);
  if (starts.length === 0 && !options.computerOptional)
    problems.push({
      file: files.setup.files.furnishingLayout,
      id: undefined,
      message: "No start computer has a standable approach.",
    });
  const npcs = npcs0.map((c) => checked.get(c.placement.floorId)?.npcs.get(c.placement.id) ?? c);
  return {
    spec,
    furnishings: placed,
    npcs,
    starts,
    problems,
    models,
    deferred: floors.filter((id) => !now.includes(id)),
    checkFloor: (floorId) => check(floorId).problems,
  };
}

/**
 * The checks of one floor: approaches can be stood at, NPCs have a spot next to them, and
 * every target can be reached from each start computer of the floor.
 */
function checkFloor(
  spec: BuildingSpec,
  files: WorldFiles,
  placed: readonly PlacedFurnishing[],
  npcs0: readonly PlacedNpc[],
  floorId: string,
  models: FloorModelCache,
): FloorCheck {
  const problems: WorldProblem[] = [];
  let navigator: Navigator | undefined;
  const nav = (): Navigator => (navigator ??= new Navigator(models.get(floorId)));
  const layoutFile = files.setup.files.furnishingLayout;
  problems.push(...windowProblems(models.get(floorId), files));
  const picturesFile = files.setup.files.pictures;
  if (picturesFile !== undefined)
    problems.push(
      ...floorPictures(spec, files, models.get(floorId)).problems.map((p) => ({
        file: picturesFile,
        id: p.id,
        message: p.message,
      })),
    );
  problems.push(...collectibleProblems(spec, files, models.get(floorId), nav));
  const furnishings = placed.filter((f) => f.floorId === floorId);
  for (const f of furnishings) {
    if (!f.approach || !REACHED_KINDS.has(f.def.kind)) continue;
    if (!nav().canStand(f.approach))
      problems.push({
        file: layoutFile,
        id: f.id,
        message: "Nobody can stand at its approach point.",
      });
  }
  const npcs = npcs0
    .filter((c) => c.placement.floorId === floorId)
    .map((c) => {
      const approach = npcApproach(nav(), c);
      if (!approach)
        problems.push({
          file: files.setup.files.setup,
          id: c.placement.id,
          message: "Nobody can stand next to this NPC.",
        });
      return { ...c, approach };
    });
  problems.push(...walkProblems(spec, models.get(floorId), files, npcs0));
  const starts = furnishings.filter(
    (f) => isStartCandidate(f) && f.approach !== undefined && nav().canStand(f.approach),
  );
  const targets = reachTargets(spec, files, furnishings, npcs).filter((t) => t.floorId === floorId);
  const origins = starts.map((s) => ({ at: s.approach, from: `the start computer "${s.id}"` }));
  // Without a computer anywhere, everything is reached from where the run starts.
  if (!placed.some(isStartCandidate))
    origins.push({ at: entryPoint(spec, floorId), from: "the start point" });
  for (const origin of origins) {
    for (const t of targets) {
      if (!origin.at) continue;
      if (!nav().find(origin.at, t.at).ok)
        problems.push({ file: t.file, id: t.id, message: `Not reachable from ${origin.from}.` });
    }
  }
  return { problems, npcs: new Map(npcs.map((c) => [c.placement.id, c])), starts };
}

/** Manual windows of the floor that cannot be placed: interior wall, door overlap, no such wall. */
function windowProblems(model: FloorModel, files: WorldFiles): WorldProblem[] {
  const fin = files.finishes;
  if (!fin?.windows?.some((w) => w.floorId === model.floorId)) return [];
  const { problems } = placeWindows(
    model.floorId,
    model.geometry.walls,
    model.rooms,
    { procedural: false, optOut: new Set(), manual: fin.windows },
    model.wallHeightM,
  );
  return problems.map((p) => ({ file: "building-finishes.json", id: p.id, message: p.message }));
}

/** Procedural switch, per-room opt-outs and manual windows of the finishes (SCR-180). */
export function windowConfig(files: WorldFiles): WindowConfig {
  const fin = files.finishes;
  const optOut = new Set(
    (fin?.roomOverrides ?? [])
      .filter((o) => o.windows === false)
      .map((o) => `${o.floorId}/${o.spaceId}`),
  );
  return { procedural: fin?.proceduralWindows === true, optOut, manual: fin?.windows ?? [] };
}

/**
 * Where the pictures of one floor hang and lie (SCR-550). Like windows, wall offsets and sizes are
 * meters of the built floor; a floor picture's `at` is plan meters, as furnishings' is.
 */
export function floorPictures(
  spec: BuildingSpec,
  files: WorldFiles,
  model: FloorModel,
): ReturnType<typeof placePictures> {
  const mine = (files.pictures?.pictures ?? []).filter((p) => p.floorId === model.floorId);
  const floor = toGameSpec(spec).floors.find((f) => f.id === model.floorId);
  if (mine.length === 0 || !floor) return { placements: [], problems: [] };
  const { walls } = model.geometry;
  const windows = placeWindows(
    model.floorId,
    walls,
    model.rooms,
    windowConfig(files),
    model.wallHeightM,
  ).placements;
  const entries = mine.map((p) => (p.at ? { ...p, at: toGame(floor, p.at) } : p));
  return placePictures(walls, model.rooms, windows, entries, model.wallHeightM);
}

/** A collectible lies in its room, where the player can get close enough to pick it up. */
function collectibleProblems(
  spec: BuildingSpec,
  files: WorldFiles,
  model: FloorModel,
  nav: () => Navigator,
): WorldProblem[] {
  const file = files.setup.files.collectibles;
  if (file === undefined) return [];
  return collectiblesOf(files.collectibles)
    .filter((c) => c.floorId === model.floorId)
    .flatMap((c) => {
      const at = collectibleSpot(spec, model, c);
      if (!at) return [{ file, id: c.id, message: "The spot is outside its room." }];
      return nav().nearestStandable(at, NPC_REACH_M)
        ? []
        : [{ file, id: c.id, message: "Nobody can get close enough to pick it up." }];
    });
}

/** The rooms of `roomIds` that none of `starts` can walk to. */
function unreachable(
  model: FloorModel,
  nav: Navigator,
  starts: readonly Vec2[],
  roomIds: readonly string[],
): string[] {
  return roomIds.filter((roomId) => {
    const to = model.rooms.find((r) => r.id === roomId)?.interiorPoint;
    return to !== undefined && !starts.some((from) => nav.find(from, to).ok);
  });
}

/** True when a walk from `from` reaches stairs or an elevator that leads to `toFloorId`. */
function canLeaveFor(
  spec: BuildingSpec,
  model: FloorModel,
  nav: Navigator,
  from: Vec2,
  toFloorId: string,
): boolean {
  return model.connectors.some(
    (z) => leadsTo(spec, z.connectorId, model.floorId, toFloorId) && nav.find(from, z.arrival).ok,
  );
}

/** A wanderer starts on free floor, since they do not block it (SCR-976). */
function wanderProblems(
  c: PlacedNpc,
  floorId: string,
  nav: Navigator,
  file: string,
): WorldProblem[] {
  const { id, wander, floorId: home } = c.placement;
  if (!wander || home !== floorId || nav.canStand(c.position)) return [];
  return [{ file, id, message: "A wandering NPC's spot ('at') must be free floor." }];
}

/**
 * The walks that touch one floor (SCR-110, SCR-450). A walker who lives here can stand at home and
 * walk to their rooms here and to the stairs or elevator toward their other floors; a walker from
 * another floor can walk from the stairs or elevator to their rooms here.
 */
function walkProblems(
  spec: BuildingSpec,
  model: FloorModel,
  files: WorldFiles,
  npcs: readonly PlacedNpc[],
): WorldProblem[] {
  const file = files.setup.files.setup;
  const floorId = model.floorId;
  const nav = new Navigator(model, WALK_CONFIG.radius);
  const out: WorldProblem[] = [];
  for (const c of npcs) {
    const walk = c.placement.walk;
    out.push(...wanderProblems(c, floorId, nav, file));
    if (!walk) continue;
    const id = `${c.placement.id}/walk`;
    const home = c.placement.floorId;
    const rooms = walkRooms(walk, home);
    const here = [...new Set(rooms.filter((r) => r.floorId === floorId).map((r) => r.spaceId))];
    const away = [...new Set(rooms.map((r) => r.floorId).filter((f) => f !== home))];
    const lives = home === floorId;
    if (lives && !nav.canStand(c.position)) {
      out.push({ file, id, message: "A walking NPC's spot ('at') must be free floor." });
      continue;
    }
    if (!lives && here.length === 0) continue;
    // Where their walks on this floor start: home, or where the stairs and elevators let off.
    const starts = lives
      ? [c.position]
      : model.connectors
          .filter((z) => leadsTo(spec, z.connectorId, floorId, home))
          .map((z) => z.arrival);
    for (const roomId of unreachable(model, nav, starts, here)) {
      const from = lives ? "their spot" : "the stairs or elevator";
      out.push({ file, id, message: `Can't walk from ${from} to "${roomId}".` });
    }
    if (!lives) continue;
    for (const other of away) {
      if (canLeaveFor(spec, model, nav, c.position, other)) continue;
      const message = `No stairs or elevator leads from their spot to floor "${other}".`;
      out.push({ file, id, message });
    }
  }
  return out;
}

/** Where to stand to talk: about 0.9 m in front of the NPC, else the nearest free spot. */
function npcApproach(nav: Navigator, c: PlacedNpc): Vec2 | undefined {
  for (let k = 0; k < 8; k += 1) {
    const a = c.facing + (k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 4);
    const p: Vec2 = [c.position[0] + Math.cos(a) * 0.9, c.position[1] + Math.sin(a) * 0.9];
    if (nav.canStand(p)) return p;
  }
  return nav.nearestStandable(c.position, NPC_REACH_M);
}

interface Target {
  readonly file: string;
  readonly id: string;
  readonly floorId: string;
  readonly at: Vec2;
}

function reachTargets(
  spec: BuildingSpec,
  files: WorldFiles,
  furnishings: readonly PlacedFurnishing[],
  npcs: readonly PlacedNpc[],
): Target[] {
  const layoutFile = files.setup.files.furnishingLayout;
  const out: Target[] = [];
  for (const f of furnishings)
    if (f.approach && REACHED_KINDS.has(f.def.kind))
      out.push({ file: layoutFile, id: f.id, floorId: f.floorId, at: f.approach });
  for (const c of npcs)
    if (c.approach)
      out.push({
        file: files.setup.files.setup,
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
        file: files.setup.files.setup,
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

/** A room binding of the setup: the room and the door used as its entrance. */
export interface RoomEntrance {
  readonly floorId: string;
  readonly spaceId: string;
  readonly entranceConnectionId: string;
}

/**
 * Where the player stands just outside a room's entrance door, facing it (meetings: the calendar
 * teleport and "put outside the door", round 3 items 27 and 28). `model` is the entrance floor's
 * model. Undefined when the door is unknown or nobody can stand near it outside the room.
 */
export function entranceSpot(model: FloorModel, entrance: RoomEntrance): SpawnPoint | undefined {
  if (model.floorId !== entrance.floorId) return undefined;
  const door = model.doors.find((d) => d.id === entrance.entranceConnectionId);
  if (!door) return undefined;
  const room = model.rooms.find((r) => r.id === entrance.spaceId);
  const nav = new Navigator(model);
  const c = door.position;
  const inside = room?.interiorPoint ?? c;
  // Prefer the side of the door away from the room's interior.
  const away: Vec2 = [c[0] - inside[0], c[1] - inside[1]];
  let best: { p: Vec2; score: number } | undefined;
  for (const r of [0.8, 1.1, 1.5]) {
    for (let k = 0; k < 16; k += 1) {
      const a = (k / 16) * Math.PI * 2;
      const p: Vec2 = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
      if (room && polygonContains(room.polygon, p)) continue;
      if (!nav.canStand(p)) continue;
      const score = (p[0] - c[0]) * away[0] + (p[1] - c[1]) * away[1];
      if (!best || score > best.score) best = { p, score };
    }
    if (best) break;
  }
  if (!best) return undefined;
  return {
    floorId: entrance.floorId,
    position: best.p,
    facing: Math.atan2(c[1] - best.p[1], c[0] - best.p[0]),
    source: "room",
    startDeskIndex: undefined,
  };
}

/** The middle of a room (average of its corners) in game meters, for a map symbol. */
export function roomCenter(spec: BuildingSpec, floorId: string, spaceId: string): Vec2 | undefined {
  const floor = toGameSpec(spec).floors.find((f) => f.id === floorId);
  const room = floor?.rooms.find((r) => r.id === spaceId);
  if (!floor || !room || room.polygon.length === 0) return undefined;
  let x = 0;
  let y = 0;
  for (const v of room.polygon) {
    const p = pixelToPlan(floor.transform, v);
    x += p[0];
    y += p[1];
  }
  return [x / room.polygon.length, y / room.polygon.length];
}
