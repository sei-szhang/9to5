/** The score, the time limit and small helpers the games share. */
import type { Cell } from "../types";
import type { Rng } from "../../../core";

/** The longest a game lasts, and the limit of a level that sets none (SCR-810). */
export const GAME_SECONDS = 30;

/** Share of the time limit within which speed costs nothing. */
const FULL_SPEED = 0.5;

/** Score a stapler press that misses takes off. */
export const MISS_COST = 0.1;

/**
 * The score that scales PP (SCR-810): how right the answer is, less for slowness. Full marks in the
 * first half of the time limit, then falling evenly to half of them at its end.
 */
export function gameScore(quality: number, used: number): number {
  const late = Math.max(0, Math.min(1, used) - FULL_SPEED);
  return Math.round(quality * (1 - late) * 100) / 100;
}

/** A cell as a map key. */
export const key = (c: Cell): string => `${String(c[0])},${String(c[1])}`;

/** Whether two cells are the same. */
export const same = (a: Cell, b: Cell): boolean => a[0] === b[0] && a[1] === b[1];

/** Whether two cells share a side. */
export const adjacent = (a: Cell, b: Cell): boolean =>
  Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;

/** A seeded order of 0 … n-1. */
export function shuffledOrder(n: number, rng: Rng): number[] {
  const out = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i -= 1) {
    const j = rng.int(0, i);
    [out[i], out[j]] = [out[j] ?? 0, out[i] ?? 0];
  }
  return out;
}
