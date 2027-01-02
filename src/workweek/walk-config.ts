/** Tunables of walking NPCs (round-3 item 25, SCR-110). Lengths in m, times in s. */
export const WALK_CONFIG = {
  /** Walking speed (m/s): well under the player's 2.2 walk and 3.3 run. */
  speed: 1.3,
  /** Body radius used for their paths. */
  radius: 0.25,
  /** Clearance kept from walls and furniture when picking where to stop in a room. */
  stopClearance: 0.45,
  /** A click or a chat stops a walker this long (seconds), facing the player. */
  pauseSeconds: 5,
  /** A walker waits when the player (or another walker) is this close in front (m). */
  yieldM: 0.8,
  /** After waiting this long (seconds) a walker carries on anyway. */
  yieldGiveUpS: 3,
  /** A departure more than this many game minutes old (a clock jump) puts them straight there. */
  snapAfterMinutes: 20,
  /**
   * Wandering in their own room (SCR-976): a look at one object, or two, then back to their own
   * spot (SCR-2663). Rests are in seconds: long at their spot, so they are mostly found there.
   */
  wanderSpeed: 0.8,
  wanderRestS: { min: 4, max: 14 },
  homeRestS: { min: 60, max: 120 },
  /** Stride used for the walk cycle (the player's is 1.4 m). */
  strideM: 1.2,
  dayStart: 9 * 60,
  dayEnd: 17 * 60,
} as const;
