import {
  FloorModelCache,
  chooseSpawn,
  roomAt,
  roomSpawn,
  type SpawnPoint,
  withBuildingPois,
} from "../../world";
import { Rng, type BuildingSpec, type Vec2 } from "../../core";
import { placeStation, type ComputerStation } from "../computer";
import { type SessionScene } from "../workweek-scene";
import { type Usable } from "../../render";
import { type SessionOptions } from "./types";

/** Start point, station and floor models, computed before the 3D scene (loading screen). */
export interface PreparedSession {
  readonly spawn: SpawnPoint;
  readonly placed: {
    readonly spec: BuildingSpec;
    readonly station: ComputerStation | undefined;
  };
  readonly models: FloorModelCache;
  /** Milliseconds spent preparing (start point and floor models). */
  readonly loadMs?: number;
}

function startSession(
  spec: BuildingSpec,
  options: Pick<SessionOptions, "seed" | "start" | "scene">,
  base: FloorModelCache,
): SpawnPoint {
  if (options.scene) return options.scene.spawn;
  const modelFor = (id: string) => base.get(id);
  const rng = new Rng(options.seed);
  const start = options.start;
  return (
    (start === undefined
      ? undefined
      : roomSpawn(spec, modelFor, rng, start === "random" ? undefined : start)) ??
    chooseSpawn(spec, modelFor, rng)
  );
}

/**
 * Builds the start floor, once: a Work Week world brings the models its checks
 * built; otherwise a computer station is put beside the start point (issue #40, session-only and
 * never saved) and the start floor's model just gains the station, without a second build.
 */
function finishPrepare(
  spec: BuildingSpec,
  spawn: SpawnPoint,
  base: FloorModelCache,
  scene?: SessionScene,
): PreparedSession {
  if (scene) {
    base.get(spawn.floorId);
    return { spawn, placed: { spec, station: scene.station }, models: base };
  }
  const placed = placeStation(spec, spawn, base.get(spawn.floorId));
  const models = new FloorModelCache(placed.spec);
  models.put(withBuildingPois(base.get(spawn.floorId), placed.spec));
  // Other floors the start point search built are the same with the station added elsewhere.
  for (const { id } of placed.spec.floors)
    if (id !== spawn.floorId && base.has(id)) models.put(base.get(id));
  return { spawn, placed, models };
}

/** The computer as a usable thing; none where there is no computer. */
function computerUse(
  station: ComputerStation | undefined,
  models: FloorModelCache,
  scene: SessionScene | undefined,
): Usable[] {
  if (!station) return [];
  // A world already knows the room its computer stands in.
  const room =
    scene?.markers.find((m) => m.id === scene.startId)?.roomId ??
    roomAt(models.get(station.floorId), station.position)?.id ??
    "";
  const glyph = scene?.words?.mark;
  const own = glyph === undefined ? {} : { glyph };
  return [{ ...station, ...own, id: scene?.startId ?? "station", roomId: room, mark: "computer" }];
}

/** What can carry an overhead mark: the computer, what fetch tasks search, and goal rooms. */
export function usables(
  station: ComputerStation | undefined,
  models: FloorModelCache,
  scene: SessionScene | undefined,
): Usable[] {
  return [
    ...computerUse(station, models, scene),
    ...(scene?.pickups ?? []),
    // A picture's mark stands a little off its wall, not half inside it.
    ...(scene?.readables ?? []).map((r) => ({
      id: r.id,
      floorId: r.floorId,
      roomId: r.roomId,
      get position(): Vec2 {
        const [x, y] = r.position;
        const [ax, ay] = r.approach;
        return [x + (ax - x) * 0.25, y + (ay - y) * 0.25];
      },
    })),
    ...(scene?.goalRooms ?? []),
  ];
}

/** The model cache a session starts from: the world's, else a new one. */
function baseModels(spec: BuildingSpec, scene: SessionScene | undefined): FloorModelCache {
  return scene?.models ?? new FloorModelCache(spec);
}

/** {@link prepareSession} without the loading-screen steps. */
export function prepareNow(
  spec: BuildingSpec,
  options: Pick<SessionOptions, "seed" | "start" | "scene">,
): PreparedSession {
  const base = baseModels(spec, options.scene);
  return finishPrepare(spec, startSession(spec, options, base), base, options.scene);
}

const nextFrame = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

/**
 * Prepares a session in steps, yielding between them so a loading screen can paint its progress
 * (human feedback 10). Every floor is built here (SCR-770), so the maps, their popups and the
 * stairs and elevators never wait for one. Pass the result to the `GameSession` constructor.
 */
export async function prepareSession(
  spec: BuildingSpec,
  options: Pick<SessionOptions, "seed" | "start" | "scene">,
  onProgress: (fraction: number, label: string) => void,
): Promise<PreparedSession> {
  onProgress(0.15, "Finding a start point…");
  await nextFrame();
  const t0 = performance.now();
  const base = baseModels(spec, options.scene);
  const spawn = startSession(spec, options, base);
  onProgress(0.5, "Building the floor…");
  await nextFrame();
  const prepared = finishPrepare(spec, spawn, base, options.scene);
  const floors = spec.floors.filter((f) => !prepared.models.has(f.id));
  for (const [i, f] of floors.entries()) {
    onProgress(0.6 + (0.3 * i) / floors.length, `Loading ${f.name}…`);
    await nextFrame();
    prepared.models.get(f.id);
  }
  onProgress(0.9, "Building the 3D scene…");
  await nextFrame();
  return { ...prepared, loadMs: performance.now() - t0 };
}
