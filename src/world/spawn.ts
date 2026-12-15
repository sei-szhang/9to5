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
  readonly source: "spawn-marker" | "start-desk" | "exit-door" | "floor-center";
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
  const desks = spec.markers.startDesks;
  if (desks.length > 0) {
    const index = rng.int(0, desks.length - 1);
    const desk = desks[index];
    const deskFloor = desk ? floorOf(desk.floorId) : undefined;
    if (desk && deskFloor) {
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
  }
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
  const p = standNear(model, center, Math.max(g.width, g.height) * g.cellM) ?? center;
  return {
    floorId: first.id,
    position: p,
    facing: 0,
    source: "floor-center",
    startDeskIndex: undefined,
  };
}

function standNear(model: FloorModel, p: Vec2, maxM = 2): Vec2 | undefined {
  return new Navigator(model).nearestStandable(p, maxM);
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
