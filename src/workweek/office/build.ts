/** Builds the office of a world: floors, furnishings and people. */
import {
  type Vec2,
  isCounterClockwise,
  reversePolygon,
  type FloorSpec,
  type ObstacleSpec,
  planToPixel,
  type BuildingSpec,
} from "../../core";
import { type Furnishing, rotateLocal } from "../furnish";
import type { Blueprint } from "../../plan";
import type { WorldFiles, NpcPlacement } from "../types";
import { type BuiltOffice, type PlacedFurnishing, type PlacedNpc, NPC_HALF_M } from "./types";
import { resolveWorldScale, toGameSpec } from "../../world";
import { toGame } from "../world-frame";
import { checkWorld } from "./checks";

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
