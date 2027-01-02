/** Stapler timing. */
import type { Levels } from "../types";
import { GAME_SECONDS } from "./shared";

/** Presses a Stapler Timing game allows, unless a level sets its own. */
const STAPLER_PRESSES = 6;

/** Hits that win Stapler Timing, unless a level sets its own. */
const STAPLER_HITS = 3;

// --- Stapler Timing ------------------------------------------------------------------------

/** The hits, presses and seconds of a level. */
export function staplerTargets(level: Levels["stapler-timing"]): {
  readonly hits: number;
  readonly presses: number;
  readonly seconds: number;
} {
  return {
    hits: level.hits ?? STAPLER_HITS,
    presses: level.presses ?? STAPLER_PRESSES,
    seconds: level.seconds ?? GAME_SECONDS,
  };
}

/** The width of the green zone after `hits` hits (share of the bar), much wider after help. */
export function staplerZone(level: Levels["stapler-timing"], helped: boolean, hits = 0): number {
  const width = level.zoneWidth * (level.shrink ?? 1) ** hits;
  return helped ? Math.min(0.8, width * 2.5) : width;
}

/** The middle of the green zone after `t` seconds. */
export function staplerCenter(level: Levels["stapler-timing"], t: number): number {
  const turn = (2 * Math.PI * t) / (level.swingSeconds ?? 4);
  return 0.5 + (level.zoneSwing ?? 0) * Math.sin(turn);
}

/** The marker's position after `t` seconds: it sweeps there and back, unevenly with `surge`. */
export function staplerMarker(level: Levels["stapler-timing"], t: number): number {
  // Two beats per sweep there and back; the factor keeps the marker from ever running backwards.
  const beat = level.sweepSeconds * 2 * 0.37;
  const uneven = t + ((level.surge ?? 0) * beat * Math.sin((2 * Math.PI * t) / beat)) / 7;
  const phase = (uneven / level.sweepSeconds) % 2;
  return phase <= 1 ? phase : 2 - phase;
}

/** Each press judged in order, since a shrinking zone depends on the hits before it. */
export function staplerPresses(
  level: Levels["stapler-timing"],
  helped: boolean,
  times: readonly number[],
): { readonly at: number; readonly hit: boolean }[] {
  let hits = 0;
  return times.slice(0, staplerTargets(level).presses).map((t) => {
    const at = staplerMarker(level, t);
    const half = staplerZone(level, helped, hits) / 2;
    const hit = Math.abs(at - staplerCenter(level, t)) <= half;
    if (hit) hits += 1;
    return { at, hit };
  });
}

/**
 * The misses still allowed after these presses, counting the one that loses: at 0 the level cannot
 * be won any more.
 */
export function staplerHearts(
  level: Levels["stapler-timing"],
  presses: readonly { readonly hit: boolean }[],
): number {
  const { hits, presses: most } = staplerTargets(level);
  return Math.max(0, most - hits + 1 - presses.filter((p) => !p.hit).length);
}

/** Press times that hit every time: what a perfect player would do. */
export function solveStapler(level: Levels["stapler-timing"]): number[] {
  const { hits, seconds } = staplerTargets(level);
  const times: number[] = [];
  for (let t = 0.3; t < seconds && times.length < hits; t += 0.02) {
    const at = staplerMarker(level, t);
    // Well inside the zone, not on its edge.
    if (Math.abs(at - staplerCenter(level, t)) > staplerZone(level, false, times.length) / 4)
      continue;
    times.push(t);
    t += 0.4;
  }
  return times;
}
