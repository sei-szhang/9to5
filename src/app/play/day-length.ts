/** Real minutes per workday when the player's setting is missing. */
export const DEFAULT_DAY_MINUTES = 6;

/**
 * Real minutes per workday for a run: the player's setting (`game.dayLengthMinutes`). The length of
 * a day is a game setting, not scenario content, so the rules file has no say in it.
 */
export function dayLengthFor(settingMinutes: number | undefined): number {
  return settingMinutes ?? DEFAULT_DAY_MINUTES;
}
