import { minutesOf } from "../time";
import type { Rng } from "../../core";

/** 17:00: no offer can be accepted or activity started at or after it. */
export const DAY_END = minutesOf("17:00");

/** `count` items drawn without repeats. */
export function sample<T>(items: readonly T[], count: number, rng: Rng): T[] {
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = rng.int(0, i);
    [pool[i], pool[j]] = [pool[j] as T, pool[i] as T];
  }
  return pool.slice(0, count);
}
