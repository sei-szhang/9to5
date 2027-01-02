import { useEffect, useRef } from "preact/hooks";
import type { WorkWeekRun } from "../../workweek";
import type { WorkWeekModal } from "./modal";

/** How long the last reward stays on screen before a day that ends by itself does, in ms. */
const AUTO_END_MS = 2500;

/**
 * Ends a day whose `goHome` is `auto` once it is ready and nothing is open, so that a talk, a
 * result or the computer is closed by the player first (SCR-1972).
 */
export function useAutoEnd(run: WorkWeekRun, busy: boolean, onAutoEnd: () => void): void {
  const home = run.goHome();
  const due = !busy && home?.ready === true && home.auto;
  const end = useRef(onAutoEnd);
  end.current = onAutoEnd;
  useEffect(() => {
    if (!due) return undefined;
    const timer = setTimeout(() => {
      end.current();
    }, AUTO_END_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [due]);
}

/**
 * Ends the day once Reputation is below the minimum. A talk or meeting dialog shows the answer
 * that caused it, so the day ends when the player closes it (SCR-1450).
 */
export function useBelowMinimum(
  run: WorkWeekRun,
  modal: WorkWeekModal | undefined,
  dayOver: boolean,
  end: () => void,
): void {
  // A Challenge is also played from a task's window and the task list: their answers stay up too.
  const reading =
    modal?.t === "npc" ||
    modal?.t === "meeting" ||
    (modal?.t === "task" && modal.from !== undefined) ||
    (run.challenge !== undefined && (modal?.t === "task" || modal?.t === "tasks"));
  useEffect(() => {
    if (run.over && !reading && !dayOver) end();
  }, [run.over, reading, dayOver]);
}
