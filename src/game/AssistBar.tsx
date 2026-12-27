/** Auto play and Hint on the task list (docs/spec/autoplay.md). */
import { createContext, type JSX } from "preact";
import { useContext, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { WorkWeekRun } from "../workweek";
import { overlayEsc } from "./close-lock";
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
        <AutoPlayConfirm
          gains={gainsWords(run)}
          onStart={() => {
            setAsking(false);
            assist.toggle();
          }}
          onCancel={() => {
            setAsking(false);
          }}
        />
      ) : null}
    </>
  );
}

/** The popup that asks before the first auto play of a run; Esc cancels (SCR-1783). */
function AutoPlayConfirm(props: {
  /** What the run would stop recording. */
  readonly gains: string;
  readonly onStart: () => void;
  readonly onCancel: () => void;
}): JSX.Element {
  const cancel = useRef(props.onCancel);
  cancel.current = props.onCancel;
  const button = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const esc = (): void => {
      cancel.current();
    };
    overlayEsc.current = esc;
    button.current?.focus();
    return () => {
      if (overlayEsc.current === esc) overlayEsc.current = undefined;
    };
  }, []);
  return (
    <div class="ww-hintpop">
      <div class="ww-hintpop__card" role="alertdialog" aria-label="Confirm auto play">
        <p>
          <strong>Use auto play?</strong> Any further {props.gains} from this run, today's included,
          will not be recorded.
        </p>
        <button
          ref={button}
          type="button"
          class="computer__button ww-offer__accept"
          data-testid="auto-play-confirm"
          onClick={props.onStart}
        >
          Auto play
        </button>{" "}
        <button type="button" class="computer__button" onClick={props.onCancel}>
          Cancel
        </button>
      </div>
    </div>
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
  const future = seer ? assist.future() : undefined;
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
      {future === undefined ? null : (
        <p class="ww-future" data-testid="future">
          The future says: "{future}"
        </p>
      )}
    </div>
  );
}
