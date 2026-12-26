import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";

/** Milliseconds a finished board stays up, taking no input, so that its last move is seen. */
export const RESULT_DELAY_MS = 1200;

/**
 * True once the result screen takes the board's place: a moment after a game that was being
 * played ends, and at once for one that was never on screen (SCR-1760).
 */
export function useResultDue(active: boolean, onScreen: boolean): boolean {
  const [due, setDue] = useState(false);
  useEffect(() => {
    if (active || !onScreen) {
      setDue(false);
      return;
    }
    const timer = setTimeout(() => {
      setDue(true);
    }, RESULT_DELAY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [active, onScreen]);
  return !active && (due || !onScreen);
}

const percent = (share: number): string => `${String(Math.round(share * 100))}%`;

/** What a finished play paid. */
export interface Paid {
  readonly ep: number;
  readonly pp: number;
}

const rewardWords = (paid: Paid): string =>
  [paid.ep > 0 ? `+${String(paid.ep)} EP` : "", paid.pp > 0 ? `+${String(paid.pp)} PP` : ""]
    .filter(Boolean)
    .join(" · ");

/**
 * The one end screen of every minigame (SCR-1760): how it went, the performance, the PP
 * multiplier and what was earned. The multiplier is left out where it changes nothing.
 */
export function GameResult(props: {
  readonly quality: number;
  /** The share of the PP earned (SCR-810). */
  readonly score?: number | undefined;
  /** What the play paid; left out outside a run. */
  readonly paid?: Paid | undefined;
}): JSX.Element {
  const { quality, score, paid } = props;
  const reward = paid ? rewardWords(paid) : "";
  const multiplied = score !== undefined && (!paid || paid.pp > 0);
  return (
    <section
      class={`mg__result ${quality === 1 ? "is-win" : quality === 0 ? "is-lose" : "is-part"}`}
      data-testid="minigame-result"
      role="status"
    >
      <h3>{quality === 1 ? "Solved!" : quality === 0 ? "Not solved." : "Partly done."}</h3>
      <dl>
        <dt>Performance</dt>
        <dd>{percent(quality)}</dd>
        {multiplied ? (
          <>
            <dt>PP multiplier</dt>
            <dd>×{score.toFixed(2)}</dd>
          </>
        ) : null}
        {reward ? (
          <>
            <dt>Rewards</dt>
            <dd>{reward}</dd>
          </>
        ) : null}
      </dl>
    </section>
  );
}
