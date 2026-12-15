import { pixelToPlan, type BuildingSpec, type Rng, type Vec2 } from "../core";
import type { FloorModel } from "./floor-model";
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
 */
export function chooseSpawn(
  spec: BuildingSpec,
  modelFor: (floorId: string) => FloorModel,
  rng: Rng,
): SpawnPoint {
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
      const p = standNear(modelFor(desk.floorId), pixelToPlan(deskFloor.transform, desk.position));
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
