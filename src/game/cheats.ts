import type { CheatCode, WorkWeekRun } from "../workweek";
import type { PlayProgress } from "./play-screen/types";

/**
 * Tester codes typed in the chat box (SCR-1751): /epm, /win, /unl and /auto. Returns what the
 * chat says the code did, or undefined for any other line.
 */
export function runCheat(
  text: string,
  game: {
    readonly run: WorkWeekRun | undefined;
    readonly progress?: PlayProgress | undefined;
    /** Ends the run's last day now. */
    readonly endWeek: (day: number) => void;
  },
): string | undefined {
  const code = /^\/(epm|win|unl|auto)$/i.exec(text.trim())?.[1]?.toLowerCase() as
    CheatCode | undefined;
  const { run } = game;
  if (!code || !run) return undefined;
  run.useCheat(code);
  if (code === "epm") {
    const max = game.progress?.fillEp?.();
    return max === undefined
      ? "/epm: this world has no perks."
      : `/epm: your EP pool is full (${String(max)}).`;
  }
  if (code === "unl") return "/unl: every door and floor is unlocked.";
  if (code === "auto") return "/auto: auto play now earns EP and PP.";
  game.endWeek(run.dayCount - 1);
  return "/win: the run is won.";
}
