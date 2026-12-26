import type { JSX } from "preact";
import { useState } from "preact/hooks";
import type { WorkWeekRun } from "../workweek";
import { useRun } from "./ww-hooks";
import { off } from "../ui";

/**
 * The one hint button, a lightbulb (SCR-1752). While it recharges it is gray, a ring shows what is
 * left, and pressing it says how long that is.
 */
export function Bulb(props: {
  /** What a hint does here; the button's tooltip. */
  readonly effect: string;
  /** Why it cannot be pressed now. */
  readonly why?: string | false | undefined;
  /** The share of the cooldown still to go, 0 to 1; 0 when it is not recharging. */
  readonly left?: number;
  readonly testId: string;
  readonly onClick?: () => void;
}): JSX.Element {
  const left = props.left ?? 0;
  return (
    <button
      type="button"
      class={`computer__button ww-bulb${left > 0 ? " is-cooling" : ""}`}
      style={left > 0 ? { "--left": String(left) } : undefined}
      data-testid={props.testId}
      aria-label="Hint"
      title={props.effect}
      {...off(props.why)}
      onClick={props.onClick}
    >
      <span class="ww-bulb__icon" aria-hidden="true">
        💡
      </span>
    </button>
  );
}

/** A hint button: a confirm dialog states the cost and the effect; one shared cooldown. */
export function HintButton(props: {
  readonly run: WorkWeekRun;
  readonly active: boolean;
  readonly effect: string;
  /** Why it is off while `active` is false. */
  readonly why?: string;
  /** A task panel: with Mastermind the hint solves it (SCR-1750). */
  readonly solves?: boolean;
  readonly onConfirm: () => void;
  /** Practice: a hint costs nothing and waits for no cooldown (SCR-1050). */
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
  // A Challenge gives no hint of any kind (SCR-1630).
  if (run.challenge) return null;
  const effect =
    props.solves && run.hasPerk("better-hints") ? "Solves it with a perfect score." : props.effect;
  const h = props.free ? { ready: true, recharge: [] as readonly number[] } : run.help;
  const charges = props.free ? 1 : run.helpCharges;
  const cool = `${(run.helpCooldownMinutes / 60).toFixed(run.helpCooldownMinutes % 60 === 0 ? 0 : 1)} h`;
  if (asking && h.ready) {
    return (
      <Confirm
        effect={effect}
        cost={
          props.free
            ? undefined
            : `Cost: hints are unavailable for ${cool} of game time afterwards.`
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
  // One button for each hint held: the ready ones first, each used one with its ring.
  const ready = charges - h.recharge.length;
  return (
    <span class="ww-bulbs">
      {Array.from({ length: ready }, (_, i) => (
        <Bulb
          key={i}
          testId={i === 0 ? "hint-button" : "hint-button-spare"}
          effect={effect}
          why={!props.active && (props.why ?? "No hint for this right now.")}
          onClick={() => {
            setAsking(true);
          }}
        />
      ))}
      {h.recharge.map((wait, i) => (
        <Bulb
          key={ready + i}
          testId="hint-button-used"
          effect={effect}
          left={Math.min(1, wait / run.helpCooldownMinutes)}
          why={`Hint is ready in ${hoursLeft(wait)}.`}
        />
      ))}
    </span>
  );
}

/** Says what a hint does and costs before it is spent. */
function Confirm(props: {
  readonly effect: string;
  readonly cost: string | undefined;
  readonly onUse: () => void;
  readonly onCancel: () => void;
}): JSX.Element {
  return (
    <div class="ww-help__confirm" role="alertdialog" aria-label="Confirm hint">
      <p>
        <strong>Use a hint?</strong> {props.effect}
        {props.cost === undefined ? null : ` ${props.cost}`}
      </p>
      <button
        type="button"
        class="computer__button ww-offer__accept"
        data-testid="hint-confirm"
        onClick={props.onUse}
      >
        Use hint
      </button>{" "}
      <button type="button" class="computer__button" onClick={props.onCancel}>
        Cancel
      </button>
    </div>
  );
}

/** "1 h 05 min" for a number of minutes. */
function hoursLeft(minutes: number): string {
  const whole = Math.ceil(minutes);
  const h = Math.floor(whole / 60);
  const m = whole % 60;
  return h > 0 ? `${String(h)} h ${String(m).padStart(2, "0")} min` : `${String(m)} min`;
}
