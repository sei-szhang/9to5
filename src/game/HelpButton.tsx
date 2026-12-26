import type { JSX } from "preact";
import { useState } from "preact/hooks";
import type { WorkWeekRun } from "../workweek";
import { useRun } from "./ww-hooks";
import { off } from "../ui";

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
}): JSX.Element | null {
  const { run } = props;
  useRun(run);
  const [asking, setOpen] = useState(false);
  const setAsking = (open: boolean): void => {
    setOpen(open);
    props.onAsking?.(open);
  };
  // A Challenge gives no help of any kind (SCR-1630).
  if (run.challenge) return null;
  const h = props.free ? { ready: true, recharge: [] as readonly number[] } : run.help;
  const charges = props.free ? 1 : run.helpCharges;
  const label = props.label ?? "Help";
  const cool = `${(run.helpCooldownMinutes / 60).toFixed(run.helpCooldownMinutes % 60 === 0 ? 0 : 1)} h`;
  if (asking && h.ready) {
    return (
      <Confirm
        effect={props.effect}
        cost={
          props.free ? undefined : `Cost: help is unavailable for ${cool} of game time afterwards.`
        }
        onUse={() => {
          setAsking(false);
          props.onConfirm();
        }}
        onCancel={() => {
          setAsking(false);
        }}
      />
    );
  }
  // One button for each help held: the ready ones first, each used one with its time to go.
  const ready = charges - h.recharge.length;
  return (
    <span class="ww-helps">
      {Array.from({ length: ready }, (_, i) => (
        <button
          key={i}
          type="button"
          class="computer__button ww-help"
          data-testid={i === 0 ? "help-button" : "help-button-spare"}
          title={props.effect}
          {...off(!props.active && "Not available now.")}
          onClick={() => {
            setAsking(true);
          }}
        >
          {label}
        </button>
      ))}
      {h.recharge.map((wait, i) => (
        <button
          key={ready + i}
          type="button"
          class="computer__button ww-help"
          data-testid="help-button-used"
          {...off(`${label} is ready in ${hoursLeft(wait)}`)}
        >
          {label} (ready in {hoursLeft(wait)})
        </button>
      ))}
    </span>
  );
}

/** Says what help does and costs before it is spent. */
function Confirm(props: {
  readonly effect: string;
  readonly cost: string | undefined;
  readonly onUse: () => void;
  readonly onCancel: () => void;
}): JSX.Element {
  return (
    <div class="ww-help__confirm" role="alertdialog" aria-label="Confirm help">
      <p>
        <strong>Use help?</strong> {props.effect}
        {props.cost === undefined ? null : ` ${props.cost}`}
      </p>
      <button
        type="button"
        class="computer__button ww-offer__accept"
        data-testid="help-confirm"
        onClick={props.onUse}
      >
        Use help
      </button>{" "}
      <button type="button" class="computer__button" onClick={props.onCancel}>
        Cancel
      </button>
    </div>
  );
}

/** "1 h 05 min" for a number of minutes. */
function hoursLeft(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.ceil(minutes % 60);
  return h > 0 ? `${String(h)} h ${String(m).padStart(2, "0")} min` : `${String(m)} min`;
}
