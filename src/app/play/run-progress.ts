import type { StoragePort } from "../../core";
import type { EpBanking, PlayProgress } from "../../game";
import {
  bankedOn,
  bonusOn,
  markPlayed,
  recordBonus,
  recordDay,
  recordFound,
  updateProgress,
  type ScenarioProgress,
} from "../scenarios/progress";

/**
 * What Play keeps of a run, saved when a day ends: the EP that day added to the scenario bank
 * (only what is above the variant's best for that day, SCR-311), and the best PP and furthest day
 * of the variant. The run itself is never stored (SCR-310): leaving drops it, with whatever it
 * earned since the last day end. Writes happen one after another; `settled` waits for them.
 */
export function runProgress(
  storage: StoragePort,
  warn: (text: string) => void,
  run: {
    readonly id: string;
    readonly variant: string;
    /** The names of the run's perks, kept with a best PP. */
    readonly perks?: readonly string[];
    /** The player's name, kept with a best PP (SCR-1420). */
    readonly character?: string | undefined;
  },
  /** The collectibles found by earlier runs. */
  found: readonly string[] = [],
): PlayProgress & { readonly settled: () => Promise<void> } {
  const { id, variant, perks = [], character } = run;
  const who = character ? { character } : {};
  let queue: Promise<void> = Promise.resolve();
  const write = (change: (p: ScenarioProgress) => ScenarioProgress): void => {
    queue = queue.then(async () => {
      const r = await updateProgress(storage, id, change);
      if (!r.saved) warn("Scores could not be saved; they last until you leave.");
    });
  };
  write((p) => markPlayed(p, new Date().toISOString()));
  return {
    found,
    onFound: (item) => {
      write((p) => recordFound(p, item));
    },
    onDayEnd: ({ day, dayEp, pp, bonus = 0 }) => {
      const at = new Date().toISOString();
      let before = 0;
      let extra = 0;
      write((p) => {
        before = bankedOn(p, variant, day + 1);
        extra = Math.max(0, bonus - bonusOn(p, variant));
        return recordBonus(
          recordDay(p, { variant, pp, day: day + 1, dayEp, at, perks, ...who }),
          variant,
          bonus,
        );
      });
      return queue.then((): EpBanking => {
        const added = Math.max(0, dayEp - before);
        return { day, earned: dayEp, before, added, ...(extra > 0 ? { bonus: extra } : {}) };
      });
    },
    settled: () => queue,
  };
}
