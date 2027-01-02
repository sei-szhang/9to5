import type { Difficulty, NetworkNeed } from "./types";
import type { SocialAxis, SocialScores } from "./social";

/**
 * Networking with coworkers (SCR-2670): a person with a `network` entry can be networked once the
 * player's social capital meets every need in it. Networked people are a collection that the world
 * remembers; they give nothing else. Pure.
 */

/** How much further a harder scenario moves each need; nothing is added to a neutral person's. */
export const NETWORK_STEP: Readonly<Record<Difficulty, number>> = {
  easy: 0,
  medium: 3,
  hard: 6,
  extreme: 9,
};

/** A need as this run asks it, and whether the run's social capital meets it. */
export interface NetworkRequirement {
  readonly axis: SocialAxis;
  readonly op: "min" | "max";
  readonly value: number;
  readonly met: boolean;
}

/** `needs` moved `step` points further from zero, against `social`. */
export function requirementsOf(
  needs: readonly NetworkNeed[],
  social: SocialScores,
  step: number,
): NetworkRequirement[] {
  return needs.map((n) => {
    const op = n.min === undefined ? "max" : "min";
    const value = op === "min" ? (n.min ?? 0) + step : (n.max ?? 0) - step;
    const met = op === "min" ? social[n.axis] >= value : social[n.axis] <= value;
    return { axis: n.axis, op, value, met };
  });
}
