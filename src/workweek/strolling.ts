/**
 * Where people who stay in one room walk to (SCR-2663): from one object of it to another, whether
 * the world furnished it or the blueprint drew it.
 */
import { onDay, type Rng, type Vec2, type WeekdayKey } from "../core";
import { roomAt, type FloorModel, type Navigator } from "../world";

/** Something to walk to and stand by. */
export interface Thing {
  readonly id: string;
  /** Its middle, game meters. */
  readonly position: Vec2;
}

/** A furnishing as far as strolling cares. */
interface Furnished {
  readonly id: string;
  readonly floorId: string;
  readonly spaceId: string;
  readonly position: Vec2;
  readonly days?: readonly WeekdayKey[] | undefined;
}

/** The objects of room `roomId` on `day` (0 = Monday). */
export function thingsIn(
  model: FloorModel,
  furnishings: readonly Furnished[],
  roomId: string,
  day: number,
): Thing[] {
  const placed = furnishings.filter(
    (f) => f.floorId === model.floorId && f.spaceId === roomId && onDay(f.days, day),
  );
  const drawn = model.geometry.props
    .map((p, i) => ({ id: `prop ${String(i)}`, position: p.position }))
    .filter((p) => roomAt(model, p.position)?.id === roomId);
  return [...placed.map((f) => ({ id: f.id, position: f.position })), ...drawn];
}

/**
 * How many objects someone strolls among: the ones nearest their own spot, so in a big room they
 * keep to their part of it and the walk to them hardly grows.
 */
const NEAREST = 2;

/** The objects of `things` that someone whose spot is `home` strolls among. */
export function nearest(things: readonly Thing[], home: Vec2): Thing[] {
  const away = (t: Thing): number => Math.hypot(t.position[0] - home[0], t.position[1] - home[1]);
  return [...things].sort((a, b) => away(a) - away(b)).slice(0, NEAREST);
}

/** How far from an object's middle someone may stand by it (m). */
const NEAR_M = 0.35;
const FAR_M = 2.2;
const STEP_M = 0.15;
const DIRECTIONS = 8;

/**
 * A free point by `thing`, in its room: from a side drawn with `rng`, the first place with room to
 * stand going out from its middle. Undefined when it is walled in.
 */
export function strollSpot(
  nav: Navigator,
  roomId: string,
  thing: Thing,
  rng: Rng,
): Vec2 | undefined {
  const first = rng.int(0, DIRECTIONS - 1);
  for (let i = 0; i < DIRECTIONS; i += 1) {
    const angle = (((first + i) % DIRECTIONS) / DIRECTIONS) * 2 * Math.PI;
    for (let d = NEAR_M; d <= FAR_M; d += STEP_M) {
      const p: Vec2 = [
        thing.position[0] + Math.cos(angle) * d,
        thing.position[1] + Math.sin(angle) * d,
      ];
      if (nav.canStand(p) && roomAt(nav.model, p)?.id === roomId) return p;
    }
  }
  return undefined;
}
