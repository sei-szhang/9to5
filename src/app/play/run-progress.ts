import type { StoragePort } from "../../core";
import type { EpBanking, PlayProgress } from "../../game";
import {
  bankedOn,
  bonusOn,
  capEp,
  endingOn,
  fillEp,
  addPlayed,
  markPlayed,
  recordBeaten,
  recordBonus,
  recordDay,
  recordEnding,
  recordFound,
  reprice,
  updateProgress,
  type WorldProgress,
} from "../worlds/progress";

/**
 * What Play keeps of a run, saved when a day ends: the EP that day added to the world bank
 * (only what is above the scenario's best for that day, SCR-311), and the best PP and furthest day
 * of the scenario. The run itself is never stored (SCR-310): leaving drops it, with whatever it
 * earned since the last day end. Writes happen one after another; `settled` waits for them.
 */
export function runProgress(
  storage: StoragePort,
  warn: (text: string) => void,
  run: {
    readonly id: string;
    readonly scenario: string;
    /** The names of the run's perks, kept with a best PP. */
    readonly perks?: readonly string[];
    /** The most EP the pool holds; no limit when unset. */
    readonly cap?: number | undefined;
    /** The perks on sale, for the prices owned ones are held at. */
    readonly offered?: readonly { readonly id: string; readonly cost: number }[];
    /** The player's name, kept with a best PP (SCR-1420). */
    readonly character?: string | undefined;
  },
  /** The collectibles found by earlier runs. */
  found: readonly string[] = [],
): PlayProgress & { readonly settled: () => Promise<void> } {
  const { id, scenario, perks = [], offered = [], cap, character } = run;
  const who = character ? { character } : {};
  let queue: Promise<void> = Promise.resolve();
  const write = (change: (p: WorldProgress) => WorldProgress): void => {
    queue = queue.then(async () => {
      const r = await updateProgress(storage, id, change);
      if (!r.saved) warn("Scores could not be saved; they last until you leave.");
    });
  };
  write((p) => markPlayed(p, new Date().toISOString()));
  return {
    found,
    onPlayed: (ms) => {
      write((p) => addPlayed(p, scenario, ms));
    },
    ...(cap === undefined
      ? {}
      : {
          fillEp: () => {
            write((p) => fillEp(capEp(reprice(p, offered), cap), cap));
            return cap;
          },
        }),
    onFound: (item) => {
      write((p) => recordFound(p, item));
    },
    onDayEnd: ({ day, dayEp, pp, bonus = 0, finished, noRecord }) => {
      const at = new Date().toISOString();
      let before = 0;
      let added = 0;
      let extra = 0;
      let ending = 0;
      let full = false;
      write((p) => {
        const had = capEp(reprice(p, offered), cap);
        before = bankedOn(had, scenario, day + 1);
        const best = finished?.pp ?? pp;
        const run = { scenario, pp: best, day: day + 1, dayEp, at, perks, cap, ...who };
        const earned = { ...run, noRecord };
        const banked = recordDay(had, earned);
        const withBonus = recordBonus(banked, scenario, bonus, cap);
        const endingEp = finished?.endingEp ?? 0;
        const done = recordEnding(withBonus, scenario, endingEp, cap);
        added = banked.ep - had.ep;
        extra = withBonus.ep - banked.ep;
        ending = done.ep - withBonus.ep;
        full =
          added < dayEp - before ||
          extra < bonus - bonusOn(had, scenario) ||
          ending < endingEp - endingOn(had, scenario);
        return finished ? recordBeaten(done, scenario) : done;
      });
      return queue.then((): EpBanking => ({
        day,
        earned: dayEp,
        before,
        added,
        ...(extra > 0 ? { bonus: extra } : {}),
        ...(ending > 0 ? { ending } : {}),
        ...(full ? { full } : {}),
      }));
    },
    settled: () => queue,
  };
}
