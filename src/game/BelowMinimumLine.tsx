import type { JSX } from "preact";
import type { WorkWeekRun } from "../workweek";

/** Under the answer that lost the run (SCR-1450). */
export function BelowMinimumLine(props: {
  readonly run: WorkWeekRun;
  readonly action: string;
}): JSX.Element | null {
  if (props.run.won)
    return (
      <p class="ww-unlock" role="status" data-testid="challenge-won">
        Challenge complete. Close this to see the results.
      </p>
    );
  if (!props.run.belowMinimum) return null;
  if (props.run.challenge)
    return (
      <p class="ww-below" role="alert">
        Out of lives. Close this to see the results.
      </p>
    );
  return (
    <p class="ww-below" role="alert">
      Your Reputation fell below the minimum of {String(props.run.minReputation)}. {props.action}
    </p>
  );
}
