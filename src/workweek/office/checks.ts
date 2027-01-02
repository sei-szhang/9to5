/** Checks that everything in the built office can be reached and used. */
import { type PlacedFurnishing, type PlacedNpc, type BuiltOffice, NPC_REACH_M } from "./types";
import { type BuildingSpec, type Vec2, pixelToPlan } from "../../core";
import { toGameSpec, FloorModelCache, Navigator, type FloorModel, placeWindows } from "../../world";
import type { WorldProblem, WorldFiles } from "../types";
import { walkRooms, leadsTo } from "../walk-route";
import { floorPictures } from "./windows";
import { collectiblesOf, collectibleSpot } from "../collectibles";
import { WALK_CONFIG } from "../walk-config";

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

/** Problems with reaching and using what is in the built office. */
export function checkWorld(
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
      message: "No starting point has a standable approach.",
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
  const origins = starts.map((s) => ({ at: s.approach, from: `the starting point "${s.id}"` }));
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
