/** Auto play and Hint on the task list (docs/autoplay.md). */
import { createContext, type JSX } from "preact";
import { useContext } from "preact/hooks";
import type { WorkWeekRun } from "../workweek";
import { HelpButton } from "./HelpButton";

/** What the Play screen lets the task list ask for. */
export interface Assist {
  /** Auto play has the wheel. */
  readonly active: boolean;
  /** Takes the wheel, or gives it back. */
  readonly toggle: () => void;
  /** Spends a help and shows what to do next. */
  readonly hint: () => void;
}

/** Set by the Play screen; without it the task list has no auto play or Hint. */
export const AssistContext = createContext<Assist | undefined>(undefined);

/** The auto play and Hint buttons. */
export function AssistBar(props: { readonly run: WorkWeekRun }): JSX.Element | null {
  const assist = useContext(AssistContext);
  if (!assist) return null;
  return (
    <div class="ww-assist">
      <button
        type="button"
        class="computer__button"
        data-testid="auto-play"
        title="Plays for you until you move or click. The run then earns no EP."
        onClick={assist.toggle}
      >
        {assist.active ? "Stop auto play" : "Auto play (no EP)"}
      </button>
      <HelpButton
        run={props.run}
        active={!assist.active}
        label="Hint"
        effect="Shows what to do next and marks the place."
        onConfirm={assist.hint}
      />
    </div>
  );
}
