import type { JSX } from "preact";

/** Share of the time under which the bar turns to its warning color. */
const LOW_SHARE = 0.25;

/**
 * The time left in a timed minigame, the same at the bottom of each: a bar that empties, with the
 * seconds written inside it.
 */
export function TimerBar(props: {
  readonly left: number;
  readonly total: number;
  /** What the time is for, after the seconds, e.g. "left". */
  readonly label: string;
}): JSX.Element {
  const left = Math.max(0, Math.min(props.left, props.total));
  const share = props.total > 0 ? left / props.total : 0;
  const text = `${String(Math.ceil(left))} s ${props.label}`;
  return (
    <div class={`mg__timebar${share <= LOW_SHARE ? " is-low" : ""}`} role="timer" aria-label={text}>
      <div
        class="mg__timebar-fill"
        style={{ width: `${String(Math.round(share * 1000) / 10)}%` }}
      />
      <span>{text}</span>
    </div>
  );
}
