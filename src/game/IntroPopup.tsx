import { isKey } from "./keybindings";
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { Button } from "../ui";
import type { DayReport } from "../workweek";
import { ObjectiveList } from "./Objectives";
import type { Intro } from "./intro";

/** The popup shown when a run starts: background, level, who you are, your goal (item 7). */
export function IntroPopup(props: {
  readonly intro: Intro;
  /** Today's objectives, when the first day has some (SCR-531). */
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
        <h2>{props.intro.title}</h2>
        {props.intro.sections.map((s) => (
          <section key={s.heading} class="intro__section">
            <h3>{s.heading}</h3>
            <p>{s.text}</p>
          </section>
        ))}
        {props.objectives ? (
          <section class="intro__section">
            <h3>Today's objectives</h3>
            <ObjectiveList report={props.objectives} view="asked" />
            <p>Miss them and the run ends at 17:00.</p>
          </section>
        ) : null}
        <p class="intro__hint" data-testid="intro-hint">
          {props.intro.firstTime}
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
