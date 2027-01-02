/** Which rooms can be walked to, and when. */
import { weekMinute } from "../time";
import type { Blueprint } from "../../plan";
import { polygonContains } from "../../core";

/** A room by floor and space id. */
export interface RoomRef {
  readonly floorId: string;
  readonly spaceId: string;
}

/** A room as one key. */
export const node = (r: RoomRef): string => `${r.floorId}/${r.spaceId}`;

const RUN_START = weekMinute(0, "09:00");

/** The time of a lock that never opens. */
export const NEVER = Number.POSITIVE_INFINITY;

/** One way from a space to another, and the locks that must be open to take it. */
export interface Edge {
  readonly to: string;
  readonly locks: readonly string[];
}

/** Spaces of every floor, joined by doors, openings, stairs and elevators. */
export function graphOf(plan: Blueprint): Map<string, Edge[]> {
  const out = new Map<string, Edge[]>();
  const add = (from: string, to: string, locks: readonly string[]): void => {
    out.set(from, [...(out.get(from) ?? []), { to, locks }]);
  };
  for (const f of plan.floors)
    for (const c of f.connections) {
      const [a, b] = c.connects.map((spaceId) => ({ floorId: f.id, spaceId }));
      if (!a || !b || c.connects.includes("outside")) continue;
      add(node(a), node(b), [c.id]);
      add(node(b), node(a), [c.id]);
    }
  for (const c of plan.connectors) {
    const stops = c.stops.flatMap((s) => {
      const floor = plan.floors.find((f) => f.id === s.floor);
      const space = floor?.spaces.find((x) => polygonContains(x.polygon, s.at));
      return floor && space ? [{ floorId: floor.id, spaceId: space.id, level: floor.level }] : [];
    });
    stops.sort((a, b) => a.level - b.level);
    // Going to a floor needs that floor open; leaving one is always possible.
    // Stairs go one stop up or down at a time (doc 08 §6); an elevator goes to any stop.
    stops.forEach((from, i) => {
      stops.forEach((to, j) => {
        if (i === j || (c.kind === "stairs" && Math.abs(i - j) > 1)) return;
        add(node(from), node(to), [to.floorId]);
      });
    });
  }
  return out;
}

/** Earliest week minute the player can be in each space, when lock `id` opens at `opens(id)`. */
export function arrivals(
  graph: ReadonlyMap<string, readonly Edge[]>,
  start: string,
  opens: (id: string) => number,
): Map<string, number> {
  const best = new Map([[start, RUN_START]]);
  const queue = [start];
  for (let from = queue.shift(); from !== undefined; from = queue.shift()) {
    const at = best.get(from) ?? NEVER;
    for (const e of graph.get(from) ?? []) {
      const t = Math.max(at, ...e.locks.map(opens));
      if (t >= (best.get(e.to) ?? NEVER)) continue;
      best.set(e.to, t);
      queue.push(e.to);
    }
  }
  return best;
}

/**
 * The spaces (`floorId/spaceId`) the player can get to from `start` while the doors and floors
 * `isLocked` names are locked.
 */
export function reachableRooms(
  plan: Blueprint,
  start: RoomRef,
  isLocked: (id: string) => boolean,
): ReadonlySet<string> {
  const opens = (id: string): number => (isLocked(id) ? NEVER : RUN_START);
  const at = arrivals(graphOf(plan), node(start), opens);
  return new Set([...at.keys()].filter((k) => (at.get(k) ?? NEVER) < NEVER));
}
