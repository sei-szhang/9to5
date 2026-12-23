/** The five workdays, Monday first, as scenario files name them. */
export const WEEKDAY_KEYS = ["mon", "tue", "wed", "thu", "fri"] as const;

/** A workday as scenario files name it. */
export type WeekdayKey = (typeof WEEKDAY_KEYS)[number];

/** True when something with these `days` is there on `day` (0 = Monday); without any, always. */
export function onDay(days: readonly WeekdayKey[] | undefined, day: number): boolean {
  const key = WEEKDAY_KEYS[day % WEEKDAY_KEYS.length];
  return days === undefined || (key !== undefined && days.includes(key));
}

/** True when two things with these `days` are ever there on the same day. */
export function shareDay(
  a: readonly WeekdayKey[] | undefined,
  b: readonly WeekdayKey[] | undefined,
): boolean {
  return WEEKDAY_KEYS.some((_, day) => onDay(a, day) && onDay(b, day));
}
