import { useState } from "preact/hooks";
import type { WorkWeekRun } from "../../workweek";

/** The epics folded shut in each run, kept while the run lasts. */
const folded = new WeakMap<WorkWeekRun, Set<string>>();

/** Which epics are folded shut, and the way to fold one (SCR-1780). */
export interface Folds {
  readonly has: (epicId: string) => boolean;
  readonly toggle: (epicId: string) => void;
}

/** The folded epics of this run. */
export function useFolds(run: WorkWeekRun): Folds {
  const [, redraw] = useState(0);
  const set = folded.get(run) ?? new Set<string>();
  folded.set(run, set);
  return {
    has: (id) => set.has(id),
    toggle: (id) => {
      if (!set.delete(id)) set.add(id);
      redraw((n) => n + 1);
    },
  };
}
