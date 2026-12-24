/** Auto play and Hint on the task list (docs/spec/autoplay.md). */
import { createContext, type JSX } from "preact";
import { useContext, useState } from "preact/hooks";
import type { WorkWeekRun } from "../workweek";
import { HelpButton } from "./HelpButton";

/** What the Play screen lets the task list ask for. */
export interface Assist {
  /** Auto play has the wheel. */
  readonly active: boolean;
  /** Takes the wheel, or gives it back. */
  readonly toggle: () => void;
  /** Spends a help and says what to do next; undefined when none was given. */
  readonly hint: () => TaskHint | undefined;
}

/** What a hint says, and the task rows it is about (SCR-1563). */
export interface TaskHint {
  readonly text: string;
  readonly taskIds: readonly string[];
}

/** Set by the Play screen; without it the task list has no auto play or Hint. */
export const AssistContext = createContext<Assist | undefined>(undefined);

/**
 * Starts and stops auto play. The first start of a run asks first, since the run is not recorded
 * from then on; taking the wheel again does not ask.
 */
function AutoPlayButton(props: {
  readonly run: WorkWeekRun;
  readonly assist: Assist;
}): JSX.Element {
  const { run, assist } = props;
  const [asking, setAsking] = useState(false);
  if (asking) {
    return (
      <div class="ww-help__confirm" role="alertdialog" aria-label="Confirm auto play">
        <p>
          <strong>Use auto play?</strong> EP and PP from this run will not be recorded.
        </p>
        <button
          type="button"
          class="computer__button ww-offer__accept"
          data-testid="auto-play-confirm"
          onClick={() => {
            setAsking(false);
            assist.toggle();
          }}
        >
          Auto play
        </button>{" "}
        <button
          type="button"
          class="computer__button"
          onClick={() => {
            setAsking(false);
          }}
        >
          Cancel
        </button>
      </div>
    );
  }
  return (
    <button
      type="button"
      class="computer__button"
      data-testid="auto-play"
      title="Plays for you until you move or click."
      onClick={() => {
        if (assist.active || run.autoplayed) assist.toggle();
        else setAsking(true);
      }}
    >
      {assist.active ? "Stop auto play" : "Auto play"}
    </button>
  );
}

/** The auto play and Hint buttons; `onHint` gets the hint that was given. */
export function AssistBar(props: {
  readonly run: WorkWeekRun;
  readonly onHint: (hint: TaskHint) => void;
}): JSX.Element | null {
  const assist = useContext(AssistContext);
  if (!assist || props.run.challenge) return null;
  return (
    <div class="ww-assist">
      <AutoPlayButton run={props.run} assist={assist} />
      <HelpButton
        run={props.run}
        active={!assist.active}
        label="Hint"
        effect="Shows what to do next and marks the place."
        onConfirm={() => {
          const hint = assist.hint();
          if (hint) props.onHint(hint);
        }}
      />
    </div>
  );
}
