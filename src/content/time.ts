import { CONTENT_VALIDATION } from "../core";

const TIME = /^(\d{2}):(\d{2})$/;

/** Minutes since midnight for "HH:MM", or undefined when malformed. */
export function parseClock(time: string): number | undefined {
  const m = TIME.exec(time);
  if (!m) return undefined;
  const hours = Number(m[1]);
  const minutes = Number(m[2]);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : undefined;
}

/** True for a workday time between 09:00 and 17:00 inclusive (doc 13 §13). */
export function isWorkdayTime(time: string): boolean {
  const t = parseClock(time);
  const start = parseClock(CONTENT_VALIDATION.dayStart) ?? 0;
  const end = parseClock(CONTENT_VALIDATION.dayEnd) ?? 0;
  return t !== undefined && t >= start && t <= end;
}

/** True for day 1 (Monday) to 5 (Friday). */
export function isWorkday(day: number): boolean {
  return Number.isInteger(day) && day >= 1 && day <= CONTENT_VALIDATION.days;
}
