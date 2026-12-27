import { useStationWords } from "./station-words";
import { fillStation } from "../workweek";
import { useStartPopupKeys } from "./start-popup";
import type { JSX } from "preact";
import { Button } from "../ui";
import type { DayReport } from "../workweek";
import { ObjectiveList } from "./Objectives";
import { FIRST_TIME_HINT, OWN_FIRST_TIME_HINT } from "./intro";
import { weekdayName } from "./Scorecard";

/**
 * The popup shown when a run starts: the first day's objectives and the first-time help line. Who
 * you are and the story are in the scenario popup before it (SCR-532).
 */
export function IntroPopup(props: {
  /** The world's name. */
  readonly title: string;
  /** The first day's objectives, when the first day has some (SCR-531). */
  readonly objectives?: DayReport | undefined;
  /** A Challenge's misses that can be survived; it has no day or first-time help to name. */
  readonly lives?: number | undefined;
  readonly onClose: () => void;
}): JSX.Element {
  const words = useStationWords();
  const dialog = useStartPopupKeys(props.onClose);
  return (
    <div class="play__scrim intro-scrim">
      <div
        ref={dialog}
        tabIndex={-1}
        class="play__dialog intro"
        role="dialog"
        aria-modal="true"
        aria-label="Welcome"
      >
        <h2>{props.title}</h2>
        <p class="intro__day">
          {props.lives === undefined ? weekdayName(0) : livesText(props.lives)}
        </p>
        {props.objectives ? (
          <section class="intro__section">
            <ObjectiveList report={props.objectives} view="asked" />
            <p>Miss them and the run ends at 5:00 PM.</p>
          </section>
        ) : null}
        {props.lives === undefined ? (
          <p class="intro__hint" data-testid="intro-hint">
            {fillStation(words.renamed ? OWN_FIRST_TIME_HINT : FIRST_TIME_HINT, words)}
          </p>
        ) : null}
        <div class="play__pause-actions">
          <Button variant="primary" onClick={props.onClose}>
            Start <kbd>Esc</kbd>
          </Button>
        </div>
      </div>
    </div>
  );
}

function livesText(misses: number): string {
  if (misses === 0) return "No misses allowed";
  return misses === 1 ? "1 miss allowed" : `${String(misses)} misses allowed`;
}
