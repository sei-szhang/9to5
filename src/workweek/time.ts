import { WEEKDAYS, type DayTime, type Weekday } from "./types";

/** Minutes after midnight of an "HH:MM" time, or NaN when it is malformed. */
export function minutesOf(hhmm: string): number {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!m) return Number.NaN;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h < 24 && min < 60 ? h * 60 + min : Number.NaN;
}

/** Index of a weekday, Monday = 0. */
export function dayIndex(day: Weekday): number {
  return WEEKDAYS.indexOf(day);
}

/** A point in the week, in minutes from Monday 00:00. */
export function weekMinute(day: Weekday | number, hhmm: string | number): number {
  const d = typeof day === "number" ? day : dayIndex(day);
  const m = typeof hhmm === "number" ? hhmm : minutesOf(hhmm);
  return d * 1440 + m;
}

/** The week minute of a deadline. */
export function deadlineMinute(d: DayTime): number {
  return weekMinute(d.day, d.at);
}

const DAY_NAMES: Readonly<Record<Weekday, string>> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
};

/** "Monday" for "mon". */
export function dayName(day: Weekday): string {
  return DAY_NAMES[day];
}

/** "Mon 2:30 PM" for a deadline. */
export function formatDeadline(d: DayTime): string {
  return `${dayName(d.day).slice(0, 3)} ${formatClock(minutesOf(d.at))}`;
}

/** "9:00 AM" for 540. */
export function formatClock(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  const h12 = ((h + 11) % 12) + 1;
  return `${String(h12)}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** "Mon 9:05 AM" for a week minute (chat and event time stamps). */
export function formatStamp(weekMin: number): string {
  const day = Math.min(4, Math.max(0, Math.floor(weekMin / 1440)));
  const name = (["mon", "tue", "wed", "thu", "fri"] as const)[day] ?? "mon";
  return `${dayName(name).slice(0, 3)} ${formatClock(((weekMin % 1440) + 1440) % 1440)}`;
}

/** "02:30" for the minutes left (never below zero), hours not wrapped at a day. */
export function formatTimeLeft(minutes: number): string {
  const m = Math.max(0, Math.ceil(minutes));
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
