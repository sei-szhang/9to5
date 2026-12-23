import type { JSX } from "preact";

const percentOf = (share: number): string => `${String(Math.round(share * 1000) / 10)}%`;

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
  /** Seconds past `total` from Extra seconds, used up last and drawn in their own color. */
  readonly bonus?: number;
}): JSX.Element {
  const bonus = props.bonus ?? 0;
  const whole = props.total + bonus;
  const left = Math.max(0, Math.min(props.left + bonus, whole));
  const share = whole > 0 ? left / whole : 0;
  const extra = whole > 0 ? Math.min(left, bonus) / whole : 0;
  const text = `${String(Math.ceil(left))} s ${props.label}`;
  return (
    <div class={`mg__timebar${share <= LOW_SHARE ? " is-low" : ""}`} role="timer" aria-label={text}>
      <div class="mg__timebar-fill" style={{ width: percentOf(share) }} />
      {extra > 0 ? <div class="mg__timebar-bonus" style={{ width: percentOf(extra) }} /> : null}
      <span>{text}</span>
    </div>
  );
}
