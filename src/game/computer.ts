import { planToPixel, type BuildingSpec, type Vec2 } from "../core";
import {
  Navigator,
  STATION_POI_SUFFIX,
  toGameSpec,
  type FloorModel,
  type SpawnPoint,
} from "../world";

/** Where the computer station stands (issue #40): beside the day's start point. */
export interface ComputerStation {
  readonly floorId: string;
  /** Plan meters (game scale). */
  readonly position: Vec2;
  /** Where the player stands to use a placed object, and how far it reaches from its middle
   *  (SCR-2001): an object of any shape and size can be the station. */
  readonly approach?: Vec2 | undefined;
  readonly reach?: number | undefined;
}

/** How close (m) to the station's approach point also counts as standing at it. */
export const APPROACH_M = 0.6;

/** True when `p` (plan meters) can use the station. */
export function atStation(s: ComputerStation, p: Vec2): boolean {
  const near = (q: Vec2, m: number): boolean => Math.hypot(p[0] - q[0], p[1] - q[1]) <= m;
  return (
    near(s.position, STATION_USE_M) || (s.approach !== undefined && near(s.approach, APPROACH_M))
  );
}

/** True when a click at `p` is on the station. */
export function onStation(s: ComputerStation, p: Vec2): boolean {
  const reach = Math.max(STATION_CLICK_M, s.reach ?? 0);
  return Math.hypot(p[0] - s.position[0], p[1] - s.position[1]) <= reach;
}

/** Distance from the start point to the station, and how close the player must be to use it. */
const STATION_OFFSET_M = 1.4;
/** How close (m) the player must stand to use the station with E. */
export const STATION_USE_M = 1.8;
/** How close (m) a click must land to the station to open it. */
export const STATION_CLICK_M = 1.0;

/**
 * Picks a standable spot about 1.4 m from the start point (trying eight directions) and adds a
 * workstation POI there, which the office draws as a desk with a monitor. Returns the building
 * to play and the station; the station is session-only and never saved.
 */
export function placeStation(
  spec: BuildingSpec,
  spawn: SpawnPoint,
  model: FloorModel,
): { readonly spec: BuildingSpec; readonly station: ComputerStation } {
  const nav = new Navigator(model);
  let position: Vec2 = spawn.position;
  for (let k = 0; k < 8; k += 1) {
    const a = spawn.facing + (k * Math.PI) / 4;
    const p: Vec2 = [
      spawn.position[0] + Math.cos(a) * STATION_OFFSET_M,
      spawn.position[1] + Math.sin(a) * STATION_OFFSET_M,
    ];
    if (nav.canStand(p) && nav.lineOfSight(spawn.position, p)) {
      position = p;
      break;
    }
  }
  const game = toGameSpec(spec);
  const floor = game.floors.find((f) => f.id === spawn.floorId);
  if (!floor) return { spec, station: { floorId: spawn.floorId, position } };
  const px = planToPixel(floor.transform, position);
  const poi = {
    id: `${floor.id}${STATION_POI_SUFFIX}`,
    origin: "manual" as const,
    confidence: 1,
    kind: "workstation" as const,
    position: [px[0], px[1]] as [number, number],
  };
  // Image pixels are the same before and after the world scale, so the POI goes into `spec`.
  const withStation: BuildingSpec = {
    ...spec,
    floors: spec.floors.map((f) => (f.id === floor.id ? { ...f, pois: [...f.pois, poi] } : f)),
  };
  return { spec: withStation, station: { floorId: floor.id, position } };
}
