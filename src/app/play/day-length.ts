/** Real minutes per workday when the player's setting is missing. */
export const DEFAULT_DAY_MINUTES = 6;

/**
 * Real minutes per workday for a run: the player's setting (`game.dayLengthMinutes`). The length of
 * a day is a game setting, not scenario content, so the rules file has no say in it.
 */
export function dayLengthFor(settingMinutes: number | undefined): number {
  return settingMinutes ?? DEFAULT_DAY_MINUTES;
}

/**
 * The values the "Work week length" slider stops at. The default sits in the middle of the track,
 * with finer steps below it and coarser ones up to the 60-minute limit above it.
 */
export const DAY_LENGTH_STOPS: readonly number[] = [
  1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 15, 20, 30, 45, 60,
];

/** The slider stop closest to a stored day length (which may lie between two stops). */
export function dayLengthStop(minutes: number): number {
  let best = 0;
  DAY_LENGTH_STOPS.forEach((v, i) => {
    if (Math.abs(v - minutes) < Math.abs((DAY_LENGTH_STOPS[best] ?? v) - minutes)) best = i;
  });
  return best;
}
