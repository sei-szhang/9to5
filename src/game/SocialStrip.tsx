/**
 * A social answer's odds as a strip in the four colors, and the slider that bounces along the
 * picked one until it stops on the color rolled (SCR-1830).
 */
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { SOCIAL_AXES, SOCIAL_AXIS_INFO, type SocialAxis, type SocialOdds } from "../workweek";

/** How long the slider moves, under the two seconds it may take. */
export const SLIDE_MS = 1800;
/** Full trips to the right end and back before it stops. */
const BOUNCES = 2;
/** From this share a segment has room for its color's name as well. */
const NAMED_FROM = 34;
/** And from this one for its number. */
const NUMBERED_FROM = 9;

/** Where the slider stops on the strip, in percent: inside the color landed on, by `spot` 0..1. */
export function stopAt(odds: SocialOdds, landed: SocialAxis, spot: number): number {
  let start = 0;
  for (const a of SOCIAL_AXES) {
    if (a === landed) break;
    start += odds[a];
  }
  // Kept off the segment's edges, so the color it stopped on is plain.
  return start + odds[landed] * (0.2 + 0.6 * spot);
}

/** The slider's place after `t` of its run (0..1): back and forth, slower and slower, to `end`. */
export function slideAt(t: number, end: number): number {
  const eased = 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
  const along = (eased * (BOUNCES * 200 + end)) % 200;
  return along <= 100 ? along : 200 - along;
}

/** Runs the slider once to `end`, then calls `onStop`; with reduced motion it is there at once. */
function useSlide(end: number | undefined, onStop: (() => void) | undefined): number {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (end === undefined) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAt(end);
      onStop?.();
      return;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = (now - start) / SLIDE_MS;
      setAt(slideAt(t, end));
      if (t < 1) frame = requestAnimationFrame(step);
      else onStop?.();
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [end]);
  return at;
}

/** An answer's odds, with the slider once it is the picked one. */
export function SocialStrip(props: {
  readonly odds: SocialOdds;
  /** Where the slider stops; only the picked answer has one. */
  readonly stop?: number | undefined;
  readonly onStop?: (() => void) | undefined;
}): JSX.Element {
  const at = useSlide(props.stop, props.onStop);
  const { odds } = props;
  const said = SOCIAL_AXES.map((a) => `${SOCIAL_AXIS_INFO[a].label} ${String(odds[a])}%`);
  return (
    <span class="ww-strip">
      <span class="visually-hidden">Chances: {said.join(", ")}</span>
      <span class="ww-strip__bar" aria-hidden="true">
        {SOCIAL_AXES.filter((a) => odds[a] > 0).map((a) => (
          <span
            key={a}
            class="ww-strip__part"
            style={{ width: `${String(odds[a])}%`, background: SOCIAL_AXIS_INFO[a].color }}
          >
            {odds[a] >= NAMED_FROM ? `${SOCIAL_AXIS_INFO[a].label} ` : ""}
            {odds[a] >= NUMBERED_FROM ? `${String(odds[a])}%` : ""}
          </span>
        ))}
      </span>
      {props.stop === undefined ? null : (
        <span
          class="ww-strip__marker"
          data-testid="social-slider"
          aria-hidden="true"
          style={{ left: `${String(at)}%` }}
        />
      )}
    </span>
  );
}
