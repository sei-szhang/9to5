/** The windows and pictures of a floor. */
import type { WorldFiles } from "../types";
import {
  type WindowConfig,
  type FloorModel,
  placePictures,
  toGameSpec,
  placeWindows,
} from "../../world";
import type { BuildingSpec } from "../../core";
import { toGame } from "../world-frame";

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
