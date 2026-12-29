/** Where a walk to something ends: right in front of it, not on it (SCR-1641). */
import type { Vec2 } from "../core";

/** How far in front of a thing to stop, meters. */
export const STAND_M = 0.9;
/** Tried in turn when nothing in front of the thing will do: a thing against a wall or a door. */
const RINGS_M = [STAND_M, 0.6, 1.2, 1.5, 1.7];
/** A stored approach point closer to the thing than this is on it, not in front. */
const ON_IT_M = 0.4;
/** Turns from the side the player comes from, tried in this order. */
const SIDES = [0, 1, -1, 2, -2, 3, -3, 4].map((k) => (k * Math.PI) / 4);

/**
 * The point to walk to. A stored approach point in front of the thing wins; else the nearest spot
 * short of it on the side the player comes from, so the last steps head toward it. Undefined when
 * nothing around it can be stood on.
 */
export function standSpot(
  from: Vec2,
  thing: { readonly position: Vec2; readonly approach: Vec2 },
  reach: number,
  canStand: (p: Vec2) => boolean,
): Vec2 | undefined {
  const { position: at, approach } = thing;
  const off = Math.hypot(approach[0] - at[0], approach[1] - at[1]);
  if (off >= ON_IT_M && off <= reach && canStand(approach)) return approach;
  const side = Math.atan2(from[1] - at[1], from[0] - at[0]);
  return RINGS_M.filter((r) => r <= reach)
    .flatMap((r) =>
      SIDES.map((turn): Vec2 => {
        const a = side + turn;
        return [at[0] + r * Math.cos(a), at[1] + r * Math.sin(a)];
      }),
    )
    .find(canStand);
}
