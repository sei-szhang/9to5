/** What the run says of going home, at one moment of one day. */
export interface LeaveState {
  readonly day: number;
  /** The run's week minute, which goes back when a morning is played again. */
  readonly now: number;
  /** The day's primary objectives and limits are met. */
  readonly passed: boolean;
  /** Leaving early is possible: passed, and the day's main tasks are finished. */
  readonly ready: boolean;
  /** The day ends by itself once ready. */
  readonly auto: boolean;
  /** What still keeps the player, when not ready. */
  readonly waiting: readonly string[];
}

/** What has been said on a day. */
export interface LeaveTold {
  readonly day: number;
  readonly now: number;
  readonly ready: boolean;
}

/**
 * The notice to show (SCR-2362): once a day when the primary objectives are met, and once more if
 * main tasks still kept the player then and are done now. An objective lost and met again says
 * nothing new; a morning played again says it again.
 */
export function leaveNews(
  told: LeaveTold | undefined,
  s: LeaveState,
  station: string,
): { readonly told: LeaveTold | undefined; readonly text?: string } {
  const said = told?.day === s.day && told.now <= s.now ? told : undefined;
  if (!s.passed || said?.ready === true || (said && !s.ready)) return { told: said };
  const next = { day: s.day, now: s.now, ready: s.ready };
  if (s.auto) return s.ready ? { told: next, text: "Objective met." } : { told: said };
  const leave = `You can leave work early at the ${station}.`;
  if (s.ready) return { told: next, text: said ? leave : `Primary objectives done. ${leave}` };
  const [first, ...more] = s.waiting;
  if (first === undefined) return { told: said };
  const rest = more.length > 0 ? ` (+${String(more.length)} more)` : "";
  return { told: next, text: `Primary objectives done. To leave early: ${first}${rest}.` };
}
