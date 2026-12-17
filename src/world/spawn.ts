import { pixelToPlan, type BuildingSpec, type Rng, type Vec2 } from "../core";
import { WORLD_CONFIG, type WorldConfig } from "./config";
import type { FloorModel } from "./floor-model";
import { toGameSpec } from "./scale";
import { Navigator } from "./navigator";

/** Where the player starts, and why (doc 08 §8). */
export interface SpawnPoint {
  readonly floorId: string;
  readonly position: Vec2;
  readonly facing: number;
  readonly source: "spawn-marker" | "start-desk" | "exit-door" | "floor-center" | "room";
  readonly startDeskIndex: number | undefined;
}

/**
 * Spawn rule of doc 08 §8: the spawn marker, else a seeded random start desk (standing next to
 * it), else inside the first exit door, else the standable point nearest the first floor's center.
 * Positions are in game meters (doc 07 §1a); `config` must match the models'.
 */
export function chooseSpawn(
  building: BuildingSpec,
  modelFor: (floorId: string) => FloorModel,
  rng: Rng,
  config: WorldConfig = WORLD_CONFIG,
): SpawnPoint {
  const spec = toGameSpec(building, config);
  const floorOf = (id: string) => spec.floors.find((f) => f.id === id);
  const marker = spec.markers.spawn;
  const markerFloor = marker ? floorOf(marker.floorId) : undefined;
  if (marker && markerFloor) {
    const p = standNear(
      modelFor(marker.floorId),
      pixelToPlan(markerFloor.transform, marker.position),
    );
    if (p)
      return {
        floorId: marker.floorId,
        position: p,
        facing: 0,
        source: "spawn-marker",
        startDeskIndex: undefined,
      };
  }
  const fromDesk = deskSpawn(spec, modelFor, rng);
  if (fromDesk) return fromDesk;
  const first = spec.floors[0];
  if (!first) throw new RangeError("Building has no floors");
  const exit = spec.floors.flatMap((f) =>
    f.doors.filter((d) => d.leadsOutside).map((d) => ({ f, d })),
  )[0];
  if (exit) {
    const p = standNear(modelFor(exit.f.id), pixelToPlan(exit.f.transform, exit.d.center), 3);
    if (p)
      return {
        floorId: exit.f.id,
        position: p,
        facing: 0,
        source: "exit-door",
        startDeskIndex: undefined,
      };
  }
  const model = modelFor(first.id);
  const g = model.grid;
  const center: Vec2 = [
    g.origin[0] + (g.width * g.cellM) / 2,
    g.origin[1] + (g.height * g.cellM) / 2,
  ];
  const p =
    standNear(model, center, Math.max(g.width, g.height) * g.cellM) ?? mainCenter(model) ?? center;
  return {
    floorId: first.id,
    position: p,
    facing: 0,
    source: "floor-center",
    startDeskIndex: undefined,
  };
}

/** A seeded start desk (the pick first, then the others), skipping desks in isolated pockets. */
function deskSpawn(
  spec: BuildingSpec,
  modelFor: (floorId: string) => FloorModel,
  rng: Rng,
): SpawnPoint | undefined {
  const floorOf = (id: string) => spec.floors.find((f) => f.id === id);
  const desks = spec.markers.startDesks;
  const first0 = desks.length > 0 ? rng.int(0, desks.length - 1) : 0;
  for (let n = 0; n < desks.length; n += 1) {
    // The seeded pick first, then the others in order: never a desk in an isolated pocket.
    const index = (first0 + n) % desks.length;
    const desk = desks[index];
    const deskFloor = desk ? floorOf(desk.floorId) : undefined;
    if (!desk || !deskFloor) continue;
    const model = modelFor(desk.floorId);
    const p = standNear(model, chairSide(model, pixelToPlan(deskFloor.transform, desk.position)));
    if (p)
      return {
        floorId: desk.floorId,
        position: p,
        facing: 0,
        source: "start-desk",
        startDeskIndex: index,
      };
  }
  return undefined;
}

/** Nearest standable point that lies in the floor's main walkable region (issue #35). */
function standNear(model: FloorModel, p: Vec2, maxM = 2): Vec2 | undefined {
  const q = new Navigator(model).nearestStandable(p, maxM);
  if (!q) return undefined;
  const main = mainRegion(model);
  const c = model.grid.cellOf(q);
  return main.has(model.grid.index(c.x, c.y)) ? q : undefined;
}

const regions = new WeakMap<FloorModel, ReadonlySet<number>>();

/**
 * Cells of the largest connected region where the agent can stand: the building's halls, not a
 * pocket closed off by walls (issue #35).
 */
export function mainRegion(model: FloorModel): ReadonlySet<number> {
  const known = regions.get(model);
  if (known) return known;
  const { grid, reach } = model;
  const radius = model.config.agentRadiusM;
  const ok = (i: number): boolean => !grid.isBlockedIndex(i) && (reach[i] ?? 0) >= radius;
  const seen = new Uint8Array(grid.width * grid.height);
  let best: number[] = [];
  for (let start = 0; start < seen.length; start += 1) {
    if (seen[start] || !ok(start)) continue;
    const region = flood(start, grid.width, grid.height, seen, ok);
    if (region.length > best.length) best = region;
  }
  const set = new Set(best);
  regions.set(model, set);
  return set;
}

function flood(
  start: number,
  width: number,
  height: number,
  seen: Uint8Array,
  ok: (i: number) => boolean,
): number[] {
  const out: number[] = [];
  const stack = [start];
  seen[start] = 1;
  while (stack.length > 0) {
    const i = stack.pop() ?? 0;
    out.push(i);
    const x = i % width;
    const y = Math.floor(i / width);
    const next = [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, y > 0 ? i - width : -1];
    next.push(y < height - 1 ? i + width : -1);
    for (const j of next) {
      if (j >= 0 && !seen[j] && ok(j)) {
        seen[j] = 1;
        stack.push(j);
      }
    }
  }
  return out;
}

/** A cell of the main region nearest the floor center, as the last resort. */
function mainCenter(model: FloorModel): Vec2 | undefined {
  const g = model.grid;
  let best: number | undefined;
  let bestD = Infinity;
  const cx = g.width / 2;
  const cy = g.height / 2;
  for (const i of mainRegion(model)) {
    const d = Math.hypot((i % g.width) - cx, Math.floor(i / g.width) - cy);
    if (d < bestD) [best, bestD] = [i, d];
  }
  return best === undefined ? undefined : g.center(best % g.width, Math.floor(best / g.width));
}

/** Distance from a desk prop's center to where its user stands (the chair side, doc 07 §4). */
const DESK_STAND_OFFSET_M = 0.95;

/**
 * Point on the chair side of the desk prop at `p`. Desk props face away from the nearest wall,
 * with the chair along their local +z, so the player starts beside the chair, not inside the desk.
 */
function chairSide(model: FloorModel, p: Vec2): Vec2 {
  const desk = model.geometry.props.find(
    (prop) =>
      prop.kind === "desk" && Math.hypot(prop.position[0] - p[0], prop.position[1] - p[1]) < 0.5,
  );
  if (!desk) return p;
  return [
    desk.position[0] + Math.sin(desk.rotationY) * DESK_STAND_OFFSET_M,
    desk.position[1] + Math.cos(desk.rotationY) * DESK_STAND_OFFSET_M,
  ];
}

/** Room types that are not a place to start a day in (corridors, stairs, lifts, plant). */
const NOT_A_START_ROOM = new Set(["corridor", "lobby", "stair", "elevator", "utility"]);

/**
 * A start point inside a room (human feedback 3 and 5): the room `pick` names
 * (`{ floorId, roomId }`), or with no pick a random open room reachable from the main halls.
 * Undefined when no such room has a standable point; callers fall back to {@link chooseSpawn}.
 */
export function roomSpawn(
  building: BuildingSpec,
  modelFor: (floorId: string) => FloorModel,
  rng: Rng,
  pick?: { readonly floorId: string; readonly roomId: string },
): SpawnPoint | undefined {
<<<<<<< HEAD
  // Candidates come from the spec, so only the chosen room's floor is built (large buildings).
  const candidates = building.floors.flatMap((f) =>
    f.rooms
      .filter((r) =>
=======
  const candidates = building.floors.flatMap((f) =>
    modelFor(f.id)
      .rooms.filter((r) =>
>>>>>>> origin/main
        pick
          ? f.id === pick.floorId && r.id === pick.roomId
          : !r.restricted && !NOT_A_START_ROOM.has(r.type),
      )
<<<<<<< HEAD
      .map((r) => ({ floorId: f.id, roomId: r.id })),
  );
  for (let left = candidates.length; left > 0; left -= 1) {
    const [c] = candidates.splice(pick ? 0 : rng.int(0, left - 1), 1);
    if (!c) continue;
    const model = modelFor(c.floorId);
    const at = model.rooms.find((r) => r.id === c.roomId)?.interiorPoint;
    if (!at) continue;
=======
      .map((r) => ({ floorId: f.id, room: r })),
  );
  for (let left = candidates.length; left > 0; left -= 1) {
    const i = pick ? 0 : rng.int(0, left - 1);
    const [c] = candidates.splice(i, 1);
    const at = c?.room.interiorPoint;
    if (!c || !at) continue;
    const model = modelFor(c.floorId);
>>>>>>> origin/main
    const p = pick ? new Navigator(model).nearestStandable(at, 2) : standNear(model, at, 2);
    if (p)
      return {
        floorId: c.floorId,
        position: p,
        facing: 0,
        source: "room",
        startDeskIndex: undefined,
      };
  }
  return undefined;
}
