import type { ComponentChildren, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { off } from "../../ui";
import { useTicker } from "../minigames/shared";
import { TimerBar } from "../minigames/TimerBar";
import { choiceLetter } from "../words";

/** An answer as its button shows it. */
export interface Choice {
  readonly id: string;
  readonly text: string;
  readonly mark?: string;
  readonly out?: boolean;
  readonly testId?: string;
  readonly extra?: ComponentChildren;
}

/** One question with its answers and, until one is picked, the time left. */
export function Asked(props: {
  readonly question: string;
  readonly seconds: number;
  readonly choices: readonly Choice[];
  readonly answered: boolean;
  readonly onPick: (choiceId: string) => void;
  /** The time is up: picks for the player. */
  readonly onTimeUp: () => void;
  /** What running out of time did, when not a pick by chance. */
  readonly lateText?: string | undefined;
  readonly children?: ComponentChildren;
}): JSX.Element {
  const [used, setUsed] = useState(0);
  const [late, setLate] = useState(false);
  const over = used >= props.seconds;
  useTicker(!props.answered && !over, (dt) => {
    setUsed((t) => Math.min(props.seconds, t + dt));
  });
  useEffect(() => {
    if (!over || props.answered) return;
    setLate(true);
    props.onTimeUp();
  }, [over]);
  return (
    <div class="ww-quiz__q">
      <p>
        <strong>{props.question}</strong>
      </p>
      {props.choices.map((c, i) => (
        <button
          key={c.id}
          type="button"
          class={`computer__button ww-choice ${c.mark ?? ""}${c.out === true ? " is-out" : ""}`}
          data-testid={c.testId}
          disabled={props.answered}
          {...off(!props.answered && c.out === true && "Ruled out by your hint.")}
          onClick={() => {
            props.onPick(c.id);
          }}
        >
          <span class="ww-choice__text">
            <b class="ww-choice__letter">{choiceLetter(i)}.</b> {c.text}
          </span>
          {c.extra}
        </button>
      ))}
      {late ? (
        <p class="ww-gatehint" role="status" data-testid="timed-out">
          {props.lateText ?? "Time ran out: picked at random."}
        </p>
      ) : null}
      {props.children}
      {props.answered ? null : (
        <TimerBar left={props.seconds - used} total={props.seconds} label="left" />
      )}
    </div>
  );
}
