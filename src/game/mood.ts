import { moodFor, type Mood } from "../core";
import type { WorkWeekRun } from "../workweek";

/** The face each run showed last, so the portrait and the figure agree and do not flicker. */
const shown = new WeakMap<WorkWeekRun, Mood>();

/** The player's expression for the run's Reputation (SCR-1470); neutral outside a run. */
export function playerMood(run: WorkWeekRun | undefined): Mood {
  if (!run) return "neutral";
  const { max } = run.files.rules.reputation;
  const mood = moodFor(run.reputation, run.minReputation, max, shown.get(run));
  shown.set(run, mood);
  return mood;
}
