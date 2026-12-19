import type { Scenario } from "../../workweek";

/**
 * Real minutes per workday for a run. The player's setting (`game.dayLengthMinutes`) decides for
 * every timed run, scenarios included; the scenario's own `clock.realMinutesPerDay` is only the
 * fallback when the setting is missing (SCR-034: the setting was ignored in scenarios). Free Play
 * has no clock.
 */
export function dayLengthFor(
  scenario: Scenario | undefined,
  settingMinutes: number | undefined,
  freePlay: boolean,
): number | undefined {
  if (freePlay) return undefined;
  return settingMinutes ?? scenario?.files.rules.clock.realMinutesPerDay;
}
