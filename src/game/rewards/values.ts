/** What moved between two looks at the run's points, for the effects of a reward (SCR-2300). */
import { SOCIAL_AXES, type SocialAxis } from "../../workweek";

/** The numbers the HUD's top left shows. */
export interface Points {
  readonly day: number;
  readonly pp: number;
  readonly ep: number;
  readonly reputation: number;
  readonly social: Readonly<Record<SocialAxis, number>>;
}

/** A bar or number of the HUD. */
export type Bar = "pp" | "ep" | "reputation" | SocialAxis;

/** The bars that rose and those that fell. */
export interface Moves {
  readonly up: readonly Bar[];
  readonly down: readonly Bar[];
}

/**
 * The bars that rose and fell. A new day sets values rather than pays them, so it moves nothing;
 * EP falls only when spent on a perk, which is no loss.
 */
export function moves(before: Points, after: Points): Moves {
  const up: Bar[] = [];
  const down: Bar[] = [];
  if (before.day !== after.day) return { up, down };
  const note = (bar: Bar, from: number, to: number): void => {
    // Bars show whole numbers: a change too small to see there is not one.
    const by = Math.round(to) - Math.round(from);
    if (by > 0) up.push(bar);
    else if (by < 0 && bar !== "ep") down.push(bar);
  };
  note("pp", before.pp, after.pp);
  note("ep", before.ep, after.ep);
  note("reputation", before.reputation, after.reputation);
  for (const a of SOCIAL_AXES) note(a, before.social[a], after.social[a]);
  return { up, down };
}
