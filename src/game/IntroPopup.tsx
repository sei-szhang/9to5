import { isKey } from "./keybindings";
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { Button } from "../ui";
import type { DayReport } from "../workweek";
import { ObjectiveList } from "./Objectives";
import { FIRST_TIME_HINT } from "./intro";
import { weekdayName } from "./Scorecard";

/**
 * The popup shown when a run starts: the first day's objectives and the first-time help line. Who
 * you are and the story are in the variant popup before it (SCR-532).
 */
export function IntroPopup(props: {
  /** The scenario's name. */
  readonly title: string;
  /** The first day's objectives, when the first day has some (SCR-531). */
  readonly objectives?: DayReport | undefined;
  readonly onClose: () => void;
}): JSX.Element {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (isKey(e, "cancel") || isKey(e, "confirm")) {
        e.stopImmediatePropagation();
        e.preventDefault();
        props.onClose();
      }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, []);
  return (
    <div class="play__scrim intro-scrim">
      <div class="play__dialog intro" role="dialog" aria-modal="true" aria-label="Welcome">
        <h2>{props.title}</h2>
        {props.objectives ? (
          <section class="intro__section">
            <h3>{weekdayName(0)}</h3>
            <ObjectiveList report={props.objectives} view="asked" />
            <p>Miss them and the run ends at 17:00.</p>
          </section>
        ) : null}
        <p class="intro__hint" data-testid="intro-hint">
          {FIRST_TIME_HINT}
        </p>
        <div class="play__pause-actions">
          <Button variant="primary" onClick={props.onClose} autoFocus>
            Start <kbd>Enter</kbd>
          </Button>
        </div>
      </div>
    </div>
  );
}
