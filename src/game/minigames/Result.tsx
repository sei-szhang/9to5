import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { signed } from "../words";

/** Milliseconds a finished board stays up, taking no input, so that its last move is seen. */
const RESULT_DELAY_MS = 1200;

/**
 * True once the result screen takes the board's place: a moment after a game that was being
 * played ends, and at once for one that was never on screen (SCR-1760).
 */
export function useResultDue(active: boolean, onScreen: boolean): boolean {
  const [due, setDue] = useState(false);
  useEffect(() => {
    if (active || !onScreen) {
      setDue(false);
      return undefined;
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
interface Paid {
  readonly ep: number;
  readonly pp: number;
}

/** The EP and PP lines of a result (SCR-1963): no EP where none is paid, no PP where none can be. */
function Rewards({ paid, ppMax, paysEp }: RunPay): JSX.Element {
  return (
    <>
      {paysEp && paid.ep > 0 ? (
        <>
          <dt>EP Rewards</dt>
          <dd data-testid="result-ep">+{paid.ep}</dd>
        </>
      ) : null}
      {ppMax > 0 ? (
        <>
          <dt>PP Rewards</dt>
          <dd data-testid="result-pp">
            {signed(paid.pp)} / {ppMax}
          </dd>
        </>
      ) : null}
    </>
  );
}

/** What a play in a run paid, and could have. */
export interface RunPay {
  readonly paid: Paid;
  /** The most PP it could pay. */
  readonly ppMax: number;
  readonly paysEp: boolean;
}

const HEADINGS = { win: "Solved!", lose: "Not solved.", part: "Partly done." } as const;

/**
 * The one end screen of every minigame and quiz (SCR-1760, SCR-1963): how it went, the
 * performance, the PP multiplier and what was earned. The multiplier is left out where it changes
 * nothing.
 */
export function GameResult(props: {
  readonly quality: number;
  /** The share of the PP earned (SCR-810). */
  readonly score?: number | undefined;
  /** What the play paid; left out outside a run. */
  readonly pay?: RunPay | undefined;
  /** In place of the heading of a game. */
  readonly headings?: Readonly<Record<keyof typeof HEADINGS, string>> | undefined;
}): JSX.Element {
  const { quality, score, pay } = props;
  const how = quality === 1 ? "win" : quality === 0 ? "lose" : "part";
  const multiplied = score !== undefined && (!pay || pay.ppMax > 0);
  return (
    <section class={`mg__result is-${how}`} data-testid="minigame-result" role="status">
      <h3>{(props.headings ?? HEADINGS)[how]}</h3>
      <dl>
        <dt>Performance</dt>
        <dd>{percent(quality)}</dd>
        {multiplied ? (
          <>
            <dt>PP multiplier</dt>
            <dd>
              {score >= 1 ? <em class="mg__perfect">Perfect score</em> : null}×{score.toFixed(2)}
            </dd>
          </>
        ) : null}
        {pay ? <Rewards {...pay} /> : null}
      </dl>
    </section>
  );
}
