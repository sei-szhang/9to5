/** Start of the 9to5 workday (issue #29): 09:00, in minutes since midnight. */
export const DAY_START_MINUTE = 9 * 60;
/** Length of the workday in game minutes: 09:00 to 17:00. */
export const DAY_GAME_MINUTES = 8 * 60;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;

/** The clock at one moment: game time of day and how far the workday has gone. */
export interface DayTime {
  /** 0-based day of the week (0 = Monday); wraps after Friday. */
  readonly day: number;
  readonly dayName: string;
  /** Minutes since midnight, 540 (09:00) … 1020 (17:00). */
  readonly minuteOfDay: number;
  /** 0 … 1 through the workday. */
  readonly progress: number;
  /** Game seconds within the minute, 0 … 59. */
  readonly second: number;
  /** "9:42 AM". */
  readonly label: string;
  /** True at 17:00. */
  readonly ended: boolean;
}

/**
 * Game time from the seconds simulated since the day began (issue #29). `dayLengthMinutes` is the
 * real-time length of a workday (settings `game.dayLengthMinutes`); the clock only advances while
 * the simulation steps, so it stops with the pause menu. Pure and deterministic.
 */
export function dayTime(secondsIntoDay: number, dayLengthMinutes: number, day = 0): DayTime {
  const progress = Math.min(1, Math.max(0, secondsIntoDay / (dayLengthMinutes * 60)));
  const gameMinutes = progress * DAY_GAME_MINUTES;
  const minuteOfDay = DAY_START_MINUTE + Math.floor(gameMinutes);
  const second = Math.min(59, Math.floor((gameMinutes - Math.floor(gameMinutes)) * 60));
  const d = ((day % WEEKDAYS.length) + WEEKDAYS.length) % WEEKDAYS.length;
  return {
    day: d,
    dayName: WEEKDAYS[d] ?? "Mon",
    minuteOfDay,
    progress,
    second,
    label: clockLabel(minuteOfDay),
    ended: progress >= 1,
  };
}

/** 12-hour digital time, e.g. "9:05 AM" or "12:30 PM". */
export function clockLabel(minuteOfDay: number): string {
  const h24 = Math.floor(minuteOfDay / 60) % 24;
  const m = minuteOfDay % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${h24 < 12 ? "AM" : "PM"}`;
}

/** 12-hour digital time with seconds, e.g. "9:05:09 AM". */
export function clockLabelSeconds(minuteOfDay: number, second: number): string {
  const h24 = Math.floor(minuteOfDay / 60) % 24;
  const m = minuteOfDay % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const two = (n: number): string => String(n).padStart(2, "0");
  return `${String(h12)}:${two(m)}:${two(second)} ${h24 < 12 ? "AM" : "PM"}`;
}
