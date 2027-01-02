/** Auto play and Hint on the task list (docs/spec/autoplay.md). */
import { createContext, type JSX } from "preact";
import { useContext, useState } from "preact/hooks";
import type { WorkWeekRun } from "../workweek";
import { ConfirmPopup } from "./ConfirmPopup";
import { HintButton } from "./HintButton";
import { RobotIcon } from "./RobotIcon";
import { gainsWords } from "./words";

/** What the Play screen lets the task list ask for. */
export interface Assist {
  /** Auto play has the wheel. */
  readonly active: boolean;
  /** Takes the wheel, or gives it back. */
  readonly toggle: () => void;
  /** Spends a hint and says what to do next; undefined when none was given. */
  readonly hint: () => TaskHint | undefined;
  /** What Future Sight shows: what to do next, at no cost. */
  readonly future: () => string | undefined;
}

/** What a hint says, and the task rows it is about (SCR-1563). */
export interface TaskHint {
  readonly text: string;
  readonly taskIds: readonly string[];
}

/** Set by the Play screen; without it the task list has no auto play or Hint. */
export const AssistContext = createContext<Assist | undefined>(undefined);

/**
 * Starts and stops auto play. The first start of a run asks first, in a popup, since the run is
 * not recorded from then on; taking the wheel again does not ask.
 */
function AutoPlayButton(props: {
  readonly run: WorkWeekRun;
  readonly assist: Assist;
}): JSX.Element {
  const { run, assist } = props;
  const [asking, setAsking] = useState(false);
  const label = assist.active ? "Stop auto play" : "Auto play";
  return (
    <>
      <button
        type="button"
        class="computer__button ww-assist__auto"
        data-testid="auto-play"
        aria-label={label}
        aria-pressed={assist.active}
        title={assist.active ? label : "Auto play: plays for you until you move or click."}
        onClick={() => {
          if (assist.active || run.autoplayed || run.cheats.has("auto")) assist.toggle();
          else setAsking(true);
        }}
      >
        <RobotIcon />
      </button>
      {asking ? (
        <ConfirmPopup
          label="Confirm auto play"
          confirm="Auto play"
          testId="auto-play-confirm"
          onConfirm={() => {
            setAsking(false);
            assist.toggle();
          }}
          onCancel={() => {
            setAsking(false);
          }}
        >
          <strong>Use auto play?</strong> Any further {gainsWords(run)} from this run, today's
          included, will not be recorded.
        </ConfirmPopup>
      ) : null}
    </>
  );
}

/** The auto play and hint buttons; `onHint` gets the hint that was given. */
export function AssistBar(props: {
  readonly run: WorkWeekRun;
  readonly onHint: (hint: TaskHint) => void;
}): JSX.Element | null {
  const assist = useContext(AssistContext);
  if (!assist || props.run.challenge) return null;
  // Future Sight says it anyway, so there is nothing to ask for (SCR-1750).
  const seer = props.run.hasPerk("early-word");
  return (
    <div class="ww-assist">
      <AutoPlayButton run={props.run} assist={assist} />
      <HintButton
        run={props.run}
        active={!assist.active && !seer}
        {...(seer ? { why: "You can see the future already." } : {})}
        effect="Shows what to do next and marks the place."
        onConfirm={() => {
          const hint = assist.hint();
          if (hint) props.onHint(hint);
        }}
      />
    </div>
  );
}

/** What Future Sight says to do next, at the top of the task list. */
export function FutureLine(props: { readonly run: WorkWeekRun }): JSX.Element | null {
  const assist = useContext(AssistContext);
  if (!assist || props.run.challenge || !props.run.hasPerk("early-word")) return null;
  const future = assist.future();
  return future === undefined ? null : (
    <p class="ww-future" data-testid="future">
      The future says: "{future}"
    </p>
  );
}
