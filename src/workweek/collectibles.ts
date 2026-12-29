import { polygonContains, type BuildingSpec, type Vec2 } from "../core";
import { Navigator, roomAt, toGameSpec, type FloorModel } from "../world";
import { toGame } from "./world-frame";
import type { Collectible, CollectiblesConfig } from "./types";

/**
 * Collectibles (SCR-1070): things hidden in the building. A found one leaves the office for the rest
 * of the run; the world's records remember it for good.
 */

/** Every collectible of a world, set by set. */
export function collectiblesOf(config: CollectiblesConfig | undefined): readonly Collectible[] {
  return (config?.sets ?? []).flatMap((s) => s.items);
}

/** The ids of the sets whose every item is in `found`. */
export function completeSets(
  config: CollectiblesConfig | undefined,
  found: ReadonlySet<string>,
): Set<string> {
  return new Set(
    (config?.sets ?? []).filter((s) => s.items.every((i) => found.has(i.id))).map((s) => s.id),
  );
}

/**
 * Where a collectible lies on its built floor, game meters; undefined outside its room. One set
 * down inside furniture lies on the free floor beside it, in the same room (SCR-2491).
 */
export function collectibleSpot(
  spec: BuildingSpec,
  model: FloorModel,
  item: Collectible,
): Vec2 | undefined {
  const floor = toGameSpec(spec).floors.find((f) => f.id === item.floorId);
  const room = model.rooms.find((r) => r.id === item.spaceId);
  if (!floor || !room) return undefined;
  let at: Vec2;
  if (item.at) at = toGame(floor, [item.at[0], item.at[1]]);
  else {
    const xs = room.polygon.map((p) => p[0]);
    const ys = room.polygon.map((p) => p[1]);
    const [px, py] = item.atPct ?? [50, 50];
    const [x, y] = [Math.min(...xs), Math.min(...ys)];
    at = [x + ((Math.max(...xs) - x) * px) / 100, y + ((Math.max(...ys) - y) * py) / 100];
  }
  if (!polygonContains(room.polygon, at)) return undefined;
  const cell = model.grid.cellOf(at);
  if (!model.grid.isBlockedIndex(model.grid.index(cell.x, cell.y))) return at;
  const free = new Navigator(model).nearestStandable(at, 2);
  return free && roomAt(model, free)?.id === room.id ? free : at;
}
