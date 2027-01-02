/** Cable connect. */
import type { Levels, Cell, Answers } from "../types";
import { same, key, adjacent } from "./shared";

/** Side of the Cable Connect grid, unless a level sets its own. */
const CABLE_SIZE = 5;

// --- Cable Connect ---------------------------------------------------------------------

/** The side of a level's grid. */
export const cableSize = (level: Levels["cable-connect"]): number => level.size ?? CABLE_SIZE;

/** Whether `path` is a cable between the two ends: on the grid, step by step, no cell twice. */
export function isCable(
  path: readonly Cell[],
  ends: readonly [Cell, Cell],
  level?: Levels["cable-connect"],
): boolean {
  const first = path[0];
  const last = path[path.length - 1];
  if (!first || !last || path.length < 2) return false;
  const [a, b] = ends;
  if (!(same(first, a) && same(last, b)) && !(same(first, b) && same(last, a))) return false;
  if (new Set(path.map(key)).size !== path.length) return false;
  const size = level ? cableSize(level) : CABLE_SIZE;
  return path.every((c, i) => {
    const on = c.every((v) => v >= 0 && v < size) && !level?.walls?.some((w) => same(w, c));
    const prev = path[i - 1];
    return on && (!prev || adjacent(prev, c));
  });
}

const STEPS = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
] as const;

/** Cables for every pair that cross nowhere, or undefined when the level has none. */
export function solveCables(level: Levels["cable-connect"]): Cell[][] | undefined {
  const { pairs } = level;
  const size = cableSize(level);
  const used = new Set([...pairs.flat(), ...(level.walls ?? [])].map(key));
  const paths: Cell[][] = [];
  let budget = 400_000; // bounds a hopeless level
  const neighbours = (at: Cell): Cell[] =>
    STEPS.map(([dr, dc]): Cell => [at[0] + dr, at[1] + dc]).filter((c) =>
      c.every((v) => v >= 0 && v < size),
    );
  /** Whether free cells still lead from one end to the other: cuts off dead branches early. */
  const reaches = (from: Cell, to: Cell): boolean => {
    const seen = new Set([key(from)]);
    const queue: Cell[] = [from];
    for (let at = queue.pop(); at; at = queue.pop())
      for (const next of neighbours(at)) {
        if (same(next, to)) return true;
        if (used.has(key(next)) || seen.has(key(next))) continue;
        seen.add(key(next));
        queue.push(next);
      }
    return false;
  };
  const lay = (i: number): boolean => {
    const pair = pairs[i];
    if (!pair) return true;
    const [from, to] = pair;
    const path: Cell[] = [from];
    const step = (at: Cell): boolean => {
      if ((budget -= 1) < 0) return false;
      if (!reaches(at, to) || !pairs.slice(i + 1).every(([a, b]) => reaches(a, b))) return false;
      for (const next of neighbours(at)) {
        if (same(next, to)) {
          paths[i] = [...path, next];
          if (lay(i + 1)) return true;
          continue;
        }
        if (used.has(key(next))) continue;
        used.add(key(next));
        path.push(next);
        if (step(next)) return true;
        path.pop();
        used.delete(key(next));
      }
      return false;
    };
    return step(from);
  };
  return lay(0) ? paths : undefined;
}

/** Cables that are complete and share no cell with another pair's cable or ends. */
export function goodCables(
  level: Levels["cable-connect"],
  paths: Answers["cable-connect"],
): number {
  const { pairs } = level;
  return pairs.filter((pair, i) => {
    const path = paths[i] ?? [];
    if (!isCable(path, pair, level)) return false;
    const others = new Set([
      ...pairs.flatMap((p, j) => (j === i ? [] : p.map(key))),
      ...paths.flatMap((p, j) => (j === i ? [] : p.map(key))),
    ]);
    return path.every((c) => !others.has(key(c)));
  }).length;
}

const portOf = (pairs: Levels["cable-connect"]["pairs"], c: Cell): number =>
  pairs.findIndex((p) => p.some((e) => same(e, c)));

/** The cables drawn so far and the pair being drawn (-1: none). */
export interface CableDraft {
  readonly paths: readonly (readonly Cell[])[];
  readonly pair: number;
}

/**
 * The draft after the player reaches cell `c`: going back shortens the cable, a free neighbor
 * lengthens it, and (with `start`, a fresh touch) a port begins its pair's cable anew.
 */
export function drawCable(
  pairs: Levels["cable-connect"]["pairs"],
  { paths, pair }: CableDraft,
  c: Cell,
  start: boolean,
  walls: readonly Cell[] = [],
): CableDraft {
  const port = portOf(pairs, c);
  const path = paths[pair] ?? [];
  const last = path[path.length - 1];
  const replace = (i: number, next: readonly Cell[]): CableDraft => ({
    paths: paths.map((p, j) => (j === i ? next : p)),
    pair: i,
  });
  const inPath = path.findIndex((d) => same(d, c));
  if (inPath >= 0) return replace(pair, path.slice(0, inPath + 1));
  const complete = path.length > 1 && !!last && portOf(pairs, last) === pair;
  const taken =
    paths.some((p, j) => j !== pair && p.some((d) => same(d, c))) || walls.some((w) => same(w, c));
  if (last && adjacent(last, c) && !complete && !taken && (port === -1 || port === pair))
    return replace(pair, [...path, c]);
  return start && port >= 0 ? replace(port, [c]) : { paths, pair };
}
