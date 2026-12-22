import type { StoragePort } from "../../core";
import type { PlayProgress } from "../../game";
import {
  markPlayed,
  recordDay,
  updateProgress,
  type ScenarioProgress,
} from "../scenarios/progress";

/**
 * What Play keeps of a run: each day's EP goes to the scenario bank once (a high-water mark, so
 * replaying a day after going back in the run does not bank it twice), and the best PP and
 * furthest day of the variant, saved when a day ends. The run itself is never stored (SCR-310):
 * leaving drops it, with whatever it earned since the last day end. Writes happen one after
 * another; `settled` waits for them.
 */
export function runProgress(
  storage: StoragePort,
  warn: (text: string) => void,
  run: { readonly id: string; readonly variant: string },
): PlayProgress & { readonly settled: () => Promise<void> } {
  const { id, variant } = run;
  let banked = 0;
  let queue: Promise<void> = Promise.resolve();
  const write = (change: (p: ScenarioProgress) => ScenarioProgress): void => {
    queue = queue.then(async () => {
      const r = await updateProgress(storage, id, change);
      if (!r.saved) warn("Scores could not be saved; they last until you leave.");
    });
  };
  write((p) => markPlayed(p, new Date().toISOString()));
  return {
    onDayEnd: ({ day, ep, pp }) => {
      const epGain = Math.max(0, ep - banked);
      banked = Math.max(banked, ep);
      const at = new Date().toISOString();
      write((p) => recordDay(p, { variant, pp, day: day + 1, epGain, at }));
    },
    settled: () => queue,
  };
}
