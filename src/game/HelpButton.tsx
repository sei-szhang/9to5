import type { JSX } from "preact";
import { useState } from "preact/hooks";
import type { WorkWeekRun } from "../workweek";
import { useRun } from "./ww-hooks";

/** Contextual Help button: a confirm dialog states the cost and the effect; one shared cooldown. */
export function HelpButton(props: {
  readonly run: WorkWeekRun;
  readonly active: boolean;
  readonly effect: string;
  /** What the button says ("Help" when left out). */
  readonly label?: string;
  readonly onConfirm: () => void;
  /** Practice: help costs nothing and waits for no cooldown (SCR-1050). */
  readonly free?: boolean;
  /** Called as the confirm dialog opens and closes, so a timed game can wait. */
  readonly onAsking?: (asking: boolean) => void;
}): JSX.Element {
  const { run } = props;
  useRun(run);
  const [asking, setOpen] = useState(false);
  const setAsking = (open: boolean): void => {
    setOpen(open);
    props.onAsking?.(open);
  };
  const h = props.free ? { ready: true, minutesLeft: 0 } : run.help;
  const two = !props.free && run.helpCharges > 1;
  const label = `${props.label ?? "Help"}${two && run.help.ready ? ` ×${String(run.help.charges)}` : ""}`;
  const cool = `${(run.helpCooldownMinutes / 60).toFixed(run.helpCooldownMinutes % 60 === 0 ? 0 : 1)} h`;
  if (asking && h.ready) {
    return (
      <div class="ww-help__confirm" role="alertdialog" aria-label="Confirm help">
        <p>
          <strong>Use help?</strong> {props.effect}
          {props.free ? null : ` Cost: help is unavailable for ${cool} of game time afterwards.`}
        </p>
        <button
          type="button"
          class="computer__button ww-offer__accept"
          data-testid="help-confirm"
          onClick={() => {
            setAsking(false);
            props.onConfirm();
          }}
        >
          Use help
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
      class="computer__button ww-help"
      data-testid="help-button"
      disabled={!props.active || !h.ready}
      title={h.ready ? props.effect : `Help is ready in ${hoursLeft(h.minutesLeft)}`}
      onClick={() => {
        setAsking(true);
      }}
    >
      {h.ready ? label : `${label} (ready in ${hoursLeft(h.minutesLeft)})`}
    </button>
  );
}

/** "1 h 05 min" for a number of minutes. */
function hoursLeft(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.ceil(minutes % 60);
  return h > 0 ? `${String(h)} h ${String(m).padStart(2, "0")} min` : `${String(m)} min`;
}
