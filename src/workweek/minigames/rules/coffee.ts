/** Coffee run. */
import type { Levels, Answers } from "../types";

// --- Coffee Run ----------------------------------------------------------------------------

/** An obstacle: the lanes it blocks and the second it reaches the cup. */
export interface Obstacle {
  readonly index: number;
  readonly lanes: readonly number[];
  readonly at: number;
}

/** The obstacles in the hallway by arrival second; help leaves only the last one. */
export function coffeeObstacles(level: Levels["coffee-run"], helped: boolean): Obstacle[] {
  const gap = level.seconds / level.obstacles.length;
  const all = level.obstacles.map((o, index) => ({
    index,
    lanes: typeof o === "number" ? [o] : o,
    at: gap * (index + 1),
  }));
  return helped ? all.slice(-1) : all;
}

/** The most a walk that ends in a spill scores: the last obstacle arrives as the walk ends. */
export const SPILL_MOST = 0.95;

/** The obstacle that spilled the cup, if any: the first one met in the cup's lane. */
export function coffeeSpill(
  level: Levels["coffee-run"],
  lanes: Answers["coffee-run"],
  helped: boolean,
): Obstacle | undefined {
  return coffeeObstacles(level, helped).find((o) =>
    o.lanes.includes(lanes[o.index] ?? o.lanes[0] ?? 0),
  );
}

/** Seconds a player needs to move one lane over. */
const LANE_SECONDS = 0.25;

/** A lane to be in as each obstacle arrives, moving no faster than a player can; else undefined. */
export function solveCoffee(level: Levels["coffee-run"]): number[] | undefined {
  const obstacles = coffeeObstacles(level, false);
  const reach = Math.floor(level.seconds / obstacles.length / LANE_SECONDS);
  const dead = new Set<string>();
  const walk = (i: number, lane: number): number[] | undefined => {
    const o = obstacles[i];
    if (!o) return [];
    if (dead.has(`${String(i)},${String(lane)}`)) return undefined;
    for (const next of [lane, lane - 1, lane + 1, lane - 2, lane + 2]) {
      if (next < 0 || next > 2 || Math.abs(next - lane) > reach || o.lanes.includes(next)) continue;
      const rest = walk(i + 1, next);
      if (rest) return [next, ...rest];
    }
    dead.add(`${String(i)},${String(lane)}`);
    return undefined;
  };
  return walk(0, 1);
}
