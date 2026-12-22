import type { StoragePort } from "../../core";
import type { PlayProgress, RunSave } from "../../game";
import {
  applyDayEnd,
  checkpointSave,
  clearCheckpoint,
  loadProgress,
  markPlayed,
  updateProgress,
  type ScenarioProgress,
} from "../scenarios/progress";

/** The stored morning checkpoint of a variant, with the seed it was made under. */
export async function savedCheckpoint(
  storage: StoragePort,
  id: string,
  variant: string,
): Promise<{ readonly save: RunSave; readonly seed: number } | undefined> {
  const progress = await loadProgress(storage, id);
  const save = checkpointSave(progress, variant);
  return save && progress.checkpoint ? { save, seed: progress.checkpoint.seed } : undefined;
}

/**
 * What Play keeps of this run: each day's EP goes to the scenario bank once (a high-water mark,
 * so replaying a day after loading a save does not bank it twice), the best PP and furthest day of
 * the variant, and the morning checkpoint, all saved by themselves when a day ends (round-3 15,
 * 23, #98; round-3b 12). Writes happen one after another; `settled` waits for them.
 */
export function runProgress(
  storage: StoragePort,
  warn: (text: string) => void,
  run: {
    readonly id: string;
    readonly variant: string;
    readonly seed: number;
    readonly resume: RunSave | undefined;
  },
): PlayProgress & { readonly settled: () => Promise<void> } {
  const { id, variant, seed, resume } = run;
  let banked = resume?.run?.earnings.reduce((n, e) => n + e.ep, 0) ?? 0;
  let queue: Promise<void> = Promise.resolve();
  const write = (change: (p: ScenarioProgress) => ScenarioProgress): void => {
    queue = queue.then(async () => {
      const r = await updateProgress(storage, id, change);
      if (!r.saved) warn("Scores could not be saved; they last until you leave.");
    });
  };
  write((p) => markPlayed(p, new Date().toISOString()));
  return {
    resume,
    onDayEnd: ({ day, ep, pp, save }) => {
      const gain = Math.max(0, ep - banked);
      banked = Math.max(banked, ep);
      const at = new Date().toISOString();
      write((p) => applyDayEnd(p, { variant, seed, day, pp, epGain: gain, at, save }));
    },
    onEndRun: () => {
      write(clearCheckpoint);
    },
    settled: () => queue,
  };
}
