import type { JSX } from "preact";
import { formatStamp } from "../workweek";
import { interactionCount } from "./interactions";
import type { Interaction } from "./run-stats";

/**
 * Every conversation with a coworker, newest first, with the total (round-3 item 30). Used by
 * the character sheet and the end-of-day scorecard.
 */
export function InteractionLog(props: {
  /** Newest first (see `RunStats.interactionLog`). */
  readonly log: readonly Interaction[];
  /** Shows only this many lines (the total still counts all). */
  readonly limit?: number;
}): JSX.Element {
  const shown = props.limit === undefined ? props.log : props.log.slice(0, props.limit);
  return (
    <section class="ilog" aria-label="NPC interactions">
      <h3>
        NPC interactions <span class="ilog__total">{interactionCount(props.log)}</span>
      </h3>
      {shown.length === 0 ? (
        <p class="muted">Nobody yet. Click a coworker or press Enter and talk.</p>
      ) : (
        <ol class="ilog__list">
          {shown.map((e, i) => (
            <li key={props.log.length - i}>
              {e.minute === undefined ? null : (
                <time class="ilog__time">{formatStamp(e.minute)}</time>
              )}
              <strong>{e.name}</strong>
              {e.place ? <span class="ilog__place"> · {e.place}</span> : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
