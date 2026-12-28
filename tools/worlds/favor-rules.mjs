// What a favor pays and where its item lies (SCR-2250), for the kit and for hand-written worlds.

/** What one favor adds: Reputation, and capital to each color of the person's type. */
export const FAVOR_PAY = { reputation: 5, capital: 6 };

/** Meters a floor between two rooms counts for. */
const FLOOR_M = 15;
/** How far off the item of a favor should lie, in meters as the crow flies. */
const ERRAND_M = 25;

/**
 * The bank entry of one person's favor; a type with no color pays Reputation only. A `low` favor
 * takes the capital off instead, for a low social goal (SCR-2340).
 */
export function favorTask(personId, [title, item, desc], pickup, colored, low = false) {
  const { reputation } = FAVOR_PAY;
  const capital = low ? -FAVOR_PAY.capital : FAVOR_PAY.capital;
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
 * one behind a lock is left out.
 */
export function errandPickup(from, spots) {
  const off = (s) => {
    const meters =
      Math.hypot(s.at[0] - from.at[0], s.at[1] - from.at[1]) +
      FLOOR_M * Math.abs(s.level - from.level);
    return Math.abs(meters - ERRAND_M);
  };
  const open = spots.filter((s) => !s.locked);
  if (open.length === 0) throw new Error("no open pickup for a favor");
  return open.reduce((best, s) => (off(s) < off(best) ? s : best)).key;
}
