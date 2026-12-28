import type { CheatCode, Farewell, RunSnapshot, WorkWeekRun } from "../workweek";
import type { AiLine } from "./ai-chat";
import type { ChatEntry } from "./chat";
import type { DiscoveryState } from "./discovery";
import type { GameEvent } from "./events";
import { isLastDay, type RunStats, type StatsSnapshot } from "./run-stats";

/** What the chat window and the computer's AI Chat showed (SCR-781). */
export interface RunLogs {
  readonly events: readonly GameEvent[];
  readonly chat: readonly ChatEntry[];
  readonly ai: readonly AiLine[];
}

/** The logs before anything happened. */
export const NO_LOGS: RunLogs = { events: [], chat: [], ai: [] };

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
  /** The doors Hold the Door had open that morning (SCR-1390). */
  readonly doors?: readonly string[] | undefined;
  /** Put back on a reload, so nothing from the abandoned time stays listed. */
  readonly logs: RunLogs;
}

/** What a day end hands to Play's progress storage. */
export interface DayEndInfo {
  readonly day: number;
  /** EP earned during that day. */
  readonly dayEp: number;
  /** The run's PP so far. */
  readonly pp: number;
  /** The bonus of a week just finished (SCR-1291); 0 on other days. */
  readonly bonus?: number | undefined;
  /** A tester code was used: the run sets no PP record (SCR-1751). */
  readonly noRecord?: boolean | undefined;
  /** The day was not passed, so no record is celebrated. */
  readonly failed?: boolean | undefined;
  /** Set when this day finished the week: the scenario is beaten (SCR-1511). */
  readonly finished?: FinishedWeek | undefined;
}

/** What a passed last day adds for its ending (SCR-1510). */
export interface FinishedWeek {
  /** The EP the Reputation and ending bonuses add on top of the week's. */
  readonly endingEp: number;
  /** The run's final PP, with both bonuses. */
  readonly pp: number;
}

/** What a passed week's EP and PP come to (SCR-1781). */
export interface WeekTotals {
  /** Reputation at the end, added to EP and to PP. */
  readonly reputation: number;
  readonly epMultiplier: number;
  readonly ppMultiplier: number;
  /** The week's EP with the Reputation bonus, times the ending's multiplier. */
  readonly ep: number;
  readonly pp: number;
  /** What the ending's multiplier alone added. */
  readonly endingEp: number;
  readonly endingPp: number;
}

/** What a day end did to the EP bank (SCR-311), shown with the day's results. */
export interface EpBanking {
  /** The 0-based weekday that ended. */
  readonly day: number;
  readonly earned: number;
  /** Already banked for this day, in this run or an earlier one. */
  readonly before: number;
  readonly added: number;
  /** The finish bonus banked with the last day. */
  readonly bonus?: number | undefined;
  /** The EP the Reputation and ending bonuses added (SCR-1510, SCR-1781). */
  readonly ending?: number | undefined;
  /** The pool is at its limit, so some of the EP did not go in (SCR-1400). */
  readonly full?: boolean | undefined;
  /** The run beat the best PP the scenario had before it: the results stamp "New best". */
  readonly record?: boolean | undefined;
  /** EP of the day that was not banked because Reputation fell below the minimum (SCR-1450). */
  readonly forfeited?: number | undefined;
}

/** Whether a day lost to the minimum Reputation still adds its EP to the bank (SCR-1450). */
export const BELOW_MINIMUM_BANKS_EP = false as boolean;

/** The sentence about the EP bank in the day results. */
export function bankingText(b: EpBanking, dayName: string): string {
  if (b.forfeited !== undefined)
    return `The ${String(b.forfeited)} EP you earned on ${dayName} is not added to your bank.`;
  const week = b.bonus
    ? ` Week finished: a ${String(b.bonus)} EP bonus was added to your bank.`
    : "";
  const ending = b.ending
    ? ` Your Reputation and ending bonuses added ${String(b.ending)} EP more.`
    : "";
  if (!b.full) return dayText(b, dayName) + week + ending;
  const earned = `You earned ${String(b.earned)} EP on ${dayName}.`;
  const added = b.added > 0 ? ` ${String(b.added)} EP added to your bank.` : "";
  return `${earned}${added}${week}${ending} Your EP pool is full.`;
}

function dayText(b: EpBanking, dayName: string): string {
  const earned = `You earned ${String(b.earned)} EP on ${dayName}.`;
  if (b.before === 0) return `${earned} ${String(b.added)} EP added to your bank.`;
  const had = `${earned} ${String(b.before)} EP was already banked for this day, so`;
  return b.added > 0
    ? `${had} only the extra ${String(b.added)} EP was added to your bank.`
    : `${had} nothing was added. Only EP above ${String(b.before)} counts.`;
}

/** The save that resumes the morning after `endedDay`. */
export function daySave(
  endedDay: number,
  run: WorkWeekRun | undefined,
  stats: RunStats,
  discovery: DiscoveryState | undefined,
  logs: RunLogs = NO_LOGS,
  doors: readonly string[] = [],
): RunSave {
  const day = endedDay + 1;
  return { day, run: run?.snapshot(), stats: stats.snapshot(), discovery, logs, doors };
}

/**
 * What happens when a day ends, before the scorecard shows (round-3b 12): the day's Reputation is
 * noted, its objectives are closed (bonus EP paid, SCR-531), the next morning is kept for the run
 * on screen (not after the last day, or a day not passed) and the day's EP and the run's PP are
 * reported. A day that fell below the minimum Reputation banks no EP (SCR-1450).
 */
export function finishDay(
  day: number,
  run: WorkWeekRun | undefined,
  stats: RunStats,
  save: (endedDay: number) => unknown,
  report: ((info: DayEndInfo) => Promise<EpBanking>) | undefined,
): Promise<EpBanking> | undefined {
  stats.endDay(run?.reputation);
  const objectives = run?.closeDay(day);
  const lost = run?.belowMinimum === true;
  const last = isLastDay(day, run?.dayCount);
  const passed = !lost && objectives?.passed !== false;
  if (!last && passed) save(day);
  if (!run || !recorded(run)) return undefined;
  // A Challenge is beaten only by winning it.
  return bankDay(day, run, report, passed, finishedIf(run, last && passed));
}

/** The goodbye chat a day's end opens with: only a passed last day has one (SCR-2220). */
export function farewellOf(day: number, run: WorkWeekRun | undefined): Farewell | undefined {
  if (!run || run.challenge || !isLastDay(day, run.dayCount) || run.belowMinimum) return undefined;
  return run.dayReport(day)?.passed === false ? undefined : run.farewell();
}

/** Whether the run's EP is banked: not with auto play, unless a tester code says so. */
const recorded = (run: WorkWeekRun): boolean => !run.gainsOff;

/** The finished week of a run that passed its last day; a Challenge must also be won. */
const finishedIf = (run: WorkWeekRun, passed: boolean): FinishedWeek | undefined =>
  passed && (!run.challenge || run.won) ? finishedWeek(run) : undefined;

const weekEp = (run: WorkWeekRun): number => run.earnings.reduce((s, e) => s + e.ep, 0);

/**
 * The end of a passed week: Reputation is added to the week's EP and PP (bonus objectives
 * included), and the ending's multiplier applies to the sum. A Challenge has neither.
 */
export function weekTotals(run: WorkWeekRun): WeekTotals {
  const ending = run.challenge ? undefined : run.ending();
  const reputation = run.challenge ? 0 : Math.round(run.reputation);
  const epMultiplier = ending?.epMultiplier ?? 1;
  const ppMultiplier = ending?.ppMultiplier ?? 1;
  const before = {
    ep: run.earnsEp ? weekEp(run) + reputation : 0,
    pp: run.pp + reputation,
  };
  const ep = Math.round(before.ep * epMultiplier);
  const pp = Math.round(before.pp * ppMultiplier);
  return {
    reputation,
    epMultiplier,
    ppMultiplier,
    ep,
    pp,
    endingEp: ep - before.ep,
    endingPp: pp - before.pp,
  };
}

/** What a run that passed its last day adds to the bank and the records. */
function finishedWeek(run: WorkWeekRun): FinishedWeek {
  const { ep, pp } = weekTotals(run);
  return { endingEp: Math.max(0, ep - weekEp(run)), pp };
}

/** Reports the day's EP and the run's PP; a day lost to the minimum banks no EP (SCR-1450). */
function bankDay(
  day: number,
  run: WorkWeekRun,
  report: ((info: DayEndInfo) => Promise<EpBanking>) | undefined,
  passed: boolean,
  finished: FinishedWeek | undefined,
): Promise<EpBanking> | undefined {
  // /win jumps to the last day: what was earned on the day it was typed is that day's EP.
  const played = run.cheats.has("win") ? Math.floor(run.now / 1440) : day;
  const dayEp = run.earnings.filter((e) => e.day === played).reduce((s, e) => s + e.ep, 0);
  const noRecord = ["epm", "win", "unl"].some((c) => run.cheats.has(c as CheatCode));
  const share =
    isLastDay(day, run.dayCount) && !run.belowMinimum ? (run.scenarioRules.finishBonus ?? 0) : 0;
  const forfeit = run.belowMinimum && !BELOW_MINIMUM_BANKS_EP;
  const banked = report?.({
    day,
    dayEp: forfeit ? 0 : dayEp,
    pp: run.pp,
    bonus: Math.round(run.ep * share),
    finished,
    ...(noRecord ? { noRecord } : {}),
    ...(passed ? {} : { failed: true }),
  });
  return forfeit ? banked?.then((b) => ({ ...b, forfeited: dayEp })) : banked;
}

/** Counts one AI reply on the run and on today's scorecard column. */
export function countAiReply(run: WorkWeekRun | undefined, stats: RunStats): void {
  run?.countAiMessage();
  stats.aiReplies(1);
}
