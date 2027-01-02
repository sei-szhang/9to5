import type { BestScore, WorldProgress } from "./record";

/** The EP already banked for a scenario's day (1 = Monday). */
export function bankedOn(p: WorldProgress, scenario: string, day: number): number {
  return p.banked?.[scenario]?.[String(day)] ?? 0;
}

/**
 * A day ended: banks the part of `dayEp` above what this scenario's day has banked before, in any
 * run (SCR-311), and raises the scenario's best PP when `pp` (the run's PP so far) beats it.
 */
export function recordDay(
  p: WorldProgress,
  day: {
    readonly scenario: string;
    readonly pp: number;
    /** EP earned during the day that just ended. */
    readonly dayEp: number;
    readonly at: string;
    /** The 1-based in-game day that just ended (1 = Monday). */
    readonly day: number;
    /** The names of the run's perks. */
    readonly perks?: readonly string[];
    /** The most EP the pool holds ({@link capEp}); no limit when unset. */
    readonly cap?: number | undefined;
    /** The player's name in the run. */
    readonly character?: string;
    /** The run used a tester code: no best PP or furthest day is kept (SCR-1751). */
    readonly noRecord?: boolean | undefined;
  },
): WorldProgress {
  const old = p.best[day.scenario];
  const reached = Math.max(old?.day ?? 0, day.day);
  const better = !old || day.pp > old.pp;
  const entry: BestScore = better
    ? {
        pp: day.pp,
        at: day.at,
        day: reached,
        ...(day.perks?.length ? { perks: day.perks } : {}),
        ...(day.character ? { character: day.character } : {}),
      }
    : { ...old, day: reached };
  const next = day.noRecord ? p : { ...p, best: { ...p.best, [day.scenario]: entry } };
  const before = bankedOn(p, day.scenario, day.day);
  const added = Math.min(day.dayEp - before, room(p, day.cap));
  if (added <= 0) return next;
  // Only what went in counts as banked, so a cap raised by a new perk can still be reached.
  const days = { ...p.banked?.[day.scenario], [String(day.day)]: before + added };
  return { ...next, ep: p.ep + added, banked: { ...p.banked, [day.scenario]: days } };
}

/** The EP the pool can still take under `cap`, spent and unspent together. */
function room(p: WorldProgress, cap: number | undefined): number {
  if (cap === undefined) return Infinity;
  const spent = Object.values(p.perks?.owned ?? {}).reduce((sum, paid) => sum + paid, 0);
  return Math.max(0, cap - spent - p.ep);
}

/** Fills the pool to its limit (the tester code /epm). */
export function fillEp(p: WorldProgress, cap: number): WorldProgress {
  return { ...p, ep: p.ep + room(p, cap) };
}

/** The EP the world has earned that it still holds: unspent, and spent on perks. */
export function earnedEp(p: WorldProgress): number {
  return p.ep + Object.values(p.perks?.owned ?? {}).reduce((sum, paid) => sum + paid, 0);
}

/** Brings a pool that is above `cap` down to it: the unspent EP gives way. */
export function capEp(p: WorldProgress, cap: number | undefined): WorldProgress {
  if (cap === undefined) return p;
  const spent = Object.values(p.perks?.owned ?? {}).reduce((sum, paid) => sum + paid, 0);
  const ep = Math.min(p.ep, Math.max(0, cap - spent));
  return ep === p.ep ? p : { ...p, ep };
}

/** A finished week: banks the part of its bonus above the scenario's earlier best (SCR-1291). */
export function recordBonus(
  p: WorldProgress,
  scenario: string,
  bonus: number,
  cap?: number,
): WorldProgress {
  return recordExtra(p, scenario, BONUS_KEY, bonus, cap);
}

/**
 * The extra EP an ending's multiplier gives a finished week: banks the part above the most this
 * scenario's endings have given before (SCR-1510).
 */
export function recordEnding(
  p: WorldProgress,
  scenario: string,
  extra: number,
  cap?: number,
): WorldProgress {
  return recordExtra(p, scenario, ENDING_KEY, extra, cap);
}

/** EP that is not a day's, kept beside the days under its own key. */
function recordExtra(
  p: WorldProgress,
  scenario: string,
  key: string,
  amount: number,
  cap: number | undefined,
): WorldProgress {
  const before = p.banked?.[scenario]?.[key] ?? 0;
  const added = Math.min(amount - before, room(p, cap));
  if (added <= 0) return p;
  const banked = { ...p.banked?.[scenario], [key]: before + added };
  return { ...p, ep: p.ep + added, banked: { ...p.banked, [scenario]: banked } };
}

const BONUS_KEY = "bonus";
const ENDING_KEY = "ending";

/** The finish bonus already banked for a scenario. */
export function bonusOn(p: WorldProgress, scenario: string): number {
  return p.banked?.[scenario]?.[BONUS_KEY] ?? 0;
}

/** The ending multiplier's EP already banked for a scenario. */
export function endingOn(p: WorldProgress, scenario: string): number {
  return p.banked?.[scenario]?.[ENDING_KEY] ?? 0;
}

/** The EP bank back to zero, so every day can be banked again; best PP and days stay. */
export function resetEp(p: WorldProgress): WorldProgress {
  const { banked: _dropped, ...rest } = p;
  return { ...rest, ep: 0 };
}
