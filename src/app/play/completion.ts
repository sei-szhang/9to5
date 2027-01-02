import { scenarioMaxPp, type WorldPackage } from "../../workweek";
import { folderById, packageOf, type BestScore, type WorldProgress } from "../worlds";

const known = new WeakMap<WorldPackage, ReadonlyMap<string, number>>();

/** The max PP of each scenario of world `id`, worked out once per package. */
export function maxPpOf(id: string): ReadonlyMap<string, number> {
  const folder = folderById(id);
  // The hosted version knows them before the world is downloaded (SCR-2550).
  if (folder?.catalog) return new Map(Object.entries(folder.catalog.maxPp));
  const pkg = folder ? packageOf(folder) : undefined;
  if (!folder || !pkg) return new Map();
  let maxes = known.get(pkg);
  if (!maxes) {
    maxes = new Map(
      pkg.scenarios.flatMap((v) => {
        const max = scenarioMaxPp(pkg, v, (name) => folder.files.get(name));
        return max === undefined ? [] : [[v.id, max] as const];
      }),
    );
    known.set(pkg, maxes);
  }
  return maxes;
}

/** A share of the max as a whole percent: 100 only when all of it is there. */
const percent = (pp: number, max: number): number => Math.floor((100 * pp) / max);

/** The PP that counts towards Completion: the best, never above the max nor below nothing. */
const counted = (best: BestScore | undefined, max: number): number =>
  Math.max(0, Math.min(best?.pp ?? 0, max));

/** How much of one scenario is done, 0 to 100; undefined when it has nothing to earn. */
export function scenarioCompletion(
  best: BestScore | undefined,
  max: number | undefined,
): number | undefined {
  return max !== undefined && max > 0 ? percent(counted(best, max), max) : undefined;
}

/**
 * A world's Completion: the counted PP of all its scenarios over all their max PP. Each scenario
 * is capped first, so a surplus in one does not make up for another; unplayed ones count as 0.
 */
export function worldCompletion(
  maxes: ReadonlyMap<string, number>,
  progress: WorldProgress,
): number | undefined {
  let pp = 0;
  let max = 0;
  for (const [id, most] of maxes) {
    pp += counted(progress.best[id], most);
    max += Math.max(0, most);
  }
  return max > 0 ? percent(pp, max) : undefined;
}
