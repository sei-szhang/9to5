import type { JSX } from "preact";
import { formatStamp } from "../workweek";
import { groupInteractions, interactionCount } from "./interactions";
import type { Interaction } from "./run-stats";

/**
 * Every conversation with a colleague, newest first, with the total (round-3 item 30). Used by
 * the character sheet and the end-of-day scorecard.
 */
export function InteractionLog(props: {
  /** Newest first (see `RunStats.interactionLog`). */
  readonly log: readonly Interaction[];
  /** Shows only this many lines (the total still counts all). */
  readonly limit?: number;
  /** Leaves out the heading, for a section that has its own. */
  readonly bare?: boolean;
}): JSX.Element {
  const groups = groupInteractions(props.log);
  const shown = props.limit === undefined ? groups : groups.slice(0, props.limit);
  return (
    <section class="ilog" aria-label="Encounters">
      {props.bare ? null : (
        <h3>
          Encounters <span class="ilog__total">{interactionCount(props.log)}</span>
        </h3>
      )}
      {shown.length === 0 ? (
        <p class="muted">Nobody yet. Click a colleague or press Enter and talk.</p>
      ) : (
        <ol class="ilog__list">
          {shown.map((g, i) => (
            <li key={groups.length - i} data-count={g.count}>
              {g.latest.minute === undefined ? null : (
                <time class="ilog__time">{formatStamp(g.latest.minute)}</time>
              )}
              <strong>{g.latest.name}</strong>
              {g.count > 1 ? <span class="ilog__count"> ({String(g.count)})</span> : null}
              {g.latest.place ? <span class="ilog__place"> · {g.latest.place}</span> : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
