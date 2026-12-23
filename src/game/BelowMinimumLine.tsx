import type { JSX } from "preact";
import type { WorkWeekRun } from "../workweek";

/** Under the answer that lost the run (SCR-1450). */
export function BelowMinimumLine(props: {
  readonly run: WorkWeekRun;
  readonly action: string;
}): JSX.Element | null {
  if (!props.run.belowMinimum) return null;
  return (
    <p class="ww-below" role="alert">
      Your Reputation fell below the minimum of {String(props.run.minReputation)}. {props.action}
    </p>
  );
}
