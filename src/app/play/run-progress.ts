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

/** The day's banking for the results, naming only the extras that happened. */
function banking(
  base: EpBanking,
  extra: { bonus: number; ending: number; full: boolean; record: boolean },
): EpBanking {
  const { bonus, ending, full, record } = extra;
  return {
    ...base,
    ...(bonus > 0 ? { bonus } : {}),
    ...(ending > 0 ? { ending } : {}),
    ...(full ? { full } : {}),
    ...(record ? { record } : {}),
  };
}

/**
 * Says at each day end whether the run has beaten the scenario's earlier best PP: once when it
 * first passes it, and again for a finished week above it. `had` is the progress before the day.
 */
function recordWatch(scenario: string) {
  // The best PP from before this run, and whether the run has already been seen to beat it.
  let start: { readonly pp: number | undefined } | undefined;
  let beaten = false;
  return (
    had: WorldProgress,
    seen: {
      readonly day: number;
      readonly pp: number;
      /** Set for a finished week. */
      readonly finished: unknown;
      /** Any of these set: nothing to celebrate (a tester code, a day not passed). */
      readonly quiet: readonly (boolean | undefined)[];
    },
  ): boolean => {
    // Monday's results mean the run has started over.
    if (!start || seen.day === 0) {
      start = { pp: had.best[scenario]?.pp };
      beaten = false;
    }
    const above = start.pp !== undefined && seen.pp > start.pp;
    const record = above && !seen.quiet.includes(true) && (!beaten || seen.finished !== undefined);
    beaten ||= record;
    return record;
  };
}

/** The first-play controls overlay: whether it is due, and remembering that it was seen. */
function firstControls(due: boolean, write: (change: (p: WorldProgress) => WorldProgress) => void) {
  return {
    due,
    seen: () => {
      write((p) => ({ ...p, controlsSeen: true }));
    },
  };
}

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
  /** This world has not shown its basic controls yet. */
  controlsDue = false,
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
  const isRecord = recordWatch(scenario);
  return {
    found,
    controls: firstControls(controlsDue, write),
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
    onDayEnd: ({ day, dayEp, pp, bonus = 0, finished, noRecord, failed }) => {
      const at = new Date().toISOString();
      let before = 0;
      let added = 0;
      let extra = 0;
      let ending = 0;
      let full = false;
      let record = false;
      write((p) => {
        const had = capEp(reprice(p, offered), cap);
        before = bankedOn(had, scenario, day + 1);
        const best = finished?.pp ?? pp;
        record = isRecord(had, { day, pp: best, finished, quiet: [noRecord, failed] });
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
      return queue.then(() =>
        banking({ day, earned: dayEp, before, added }, { bonus: extra, ending, full, record }),
      );
    },
    settled: () => queue,
  };
}
