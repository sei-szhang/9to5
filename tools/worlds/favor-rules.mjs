// What a favor pays and where its item lies (SCR-2250), for the kit and for hand-written worlds.

/** What one favor adds: Reputation, and capital to each color of the person's type. */
export const FAVOR_PAY = { reputation: 5, capital: 6 };

/** Meters a floor between two rooms counts for. */
const FLOOR_M = 15;
/** How far off the item of a favor should lie, in meters as the crow flies. */
const ERRAND_M = 25;

/**
 * The bank entry of one person's favor; a type with no color pays Reputation only. A `low` favor
 * is the errand told for a scenario that wants one of their colors low (SCR-2340).
 */
export function favorTask(personId, [title, item, desc], pickup, colored, low = false) {
  const { reputation, capital } = FAVOR_PAY;
  return {
    id: `favor-${low ? "low-" : ""}${personId}`,
    title,
    description: desc,
    difficulty: "easy",
    activity: { type: "fetch", pickupKey: pickup, recipientKey: personId, itemLabel: item },
    reward: { ep: 0, ppMin: 0, ppMax: 0, reputation, ...(colored ? { capital } : {}) },
  };
}

/**
 * The pickup for a favor: about {@link ERRAND_M} from the person, so that the errand takes longer
 * than a question does and still fits a busy day. `spots` are `{ key, at: [x, y], level, locked }`;
 * one behind a lock is left out. A world whose stairs are slow sets a higher `floorMeters`, so
 * that items on the person's own floor are preferred.
 */
export function errandPickup(from, spots, floorMeters = FLOOR_M) {
  const off = (s) => {
    const meters =
      Math.hypot(s.at[0] - from.at[0], s.at[1] - from.at[1]) +
      floorMeters * Math.abs(s.level - from.level);
    return Math.abs(meters - ERRAND_M);
  };
  const open = spots.filter((s) => !s.locked);
  if (open.length === 0) throw new Error("no open pickup for a favor");
  return open.reduce((best, s) => (off(s) < off(best) ? s : best)).key;
}
