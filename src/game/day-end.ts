import type { RunSnapshot, WorkWeekRun } from "../workweek";
import type { DiscoveryState } from "./discovery";
import { isLastDay, type RunStats, type StatsSnapshot } from "./run-stats";

/**
 * A save made on the scorecard (SCR-039): the state at the start of `day` (the next morning).
 * Saves live only as long as the run on screen; quitting to the menu drops them.
 */
export interface RunSave {
  /** The 0-based weekday the save resumes at 9:00. */
  readonly day: number;
  readonly run: RunSnapshot | undefined;
  readonly stats: StatsSnapshot;
  /** Explored rooms (map symbols, D-089); undefined before the 3D view exists. */
  readonly discovery: DiscoveryState | undefined;
}

/** What a day end hands to Play's progress storage. */
export interface DayEndInfo {
  readonly day: number;
  readonly ep: number;
  readonly pp: number;
  /** The next morning; undefined after the last day. */
  readonly save: RunSave | undefined;
}

/** The save that resumes the morning after `endedDay`. */
export function daySave(
  endedDay: number,
  run: WorkWeekRun | undefined,
  stats: RunStats,
  discovery: DiscoveryState | undefined,
): RunSave {
  return { day: endedDay + 1, run: run?.snapshot(), stats: stats.snapshot(), discovery };
}

/**
 * What happens when a day ends, before the scorecard shows (round-3b 12): the day's Reputation is
 * noted, the next morning is saved (not after the last day) and EP, PP and that save are reported.
 */
export function finishDay(
  day: number,
  run: WorkWeekRun | undefined,
  stats: RunStats,
  save: (endedDay: number) => RunSave,
  report: ((info: DayEndInfo) => void) | undefined,
): void {
  stats.endDay(run?.reputation);
  const next = isLastDay(day) ? undefined : save(day);
  if (run) report?.({ day, ep: run.ep, pp: run.pp, save: next });
}

/** Counts one AI reply on the run and on today's scorecard column. */
export function countAiReply(run: WorkWeekRun | undefined, stats: RunStats): void {
  run?.countAiMessage();
  stats.aiReplies(1);
}
