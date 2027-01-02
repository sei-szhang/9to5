import type { JSX } from "preact";
import { Button } from "../ui";
import { needText, type DayReport, type GoalStatus } from "../workweek";
import { ObjectiveBar } from "./ObjectiveBar";
import { useStartPopupKeys } from "./start-popup";

/** How a day's objectives are shown: what is asked, or also whether it is met. */
type View = "asked" | "progress" | "result";

function Group(props: {
  readonly title: string;
  readonly goals: readonly GoalStatus[];
  readonly view: View;
}): JSX.Element | null {
  if (props.goals.length === 0) return null;
  return (
    <>
      <h4>{props.title}</h4>
      <ul>
        {props.goals.map((g, i) => (
          <li key={i}>
            <ObjectiveBar
              meter={g.meter}
              ep={g.ep}
              state={props.view === "asked" ? undefined : g.met ? "met" : "missed"}
            />
          </li>
        ))}
      </ul>
    </>
  );
}

/** "All of these", or the window's word with "any 2 of 3" where not all are asked. */
function primaryTitle(report: DayReport, word: string | undefined): string {
  const { need, goals } = report;
  if (word === undefined) return needText(need, goals.length);
  return need >= goals.length ? word : `${word}: any ${String(need)} of ${String(goals.length)}`;
}

/** The goals, limits and bonus goals of one day, each as a bar. */
export function ObjectiveList(props: {
  readonly report: DayReport;
  readonly view: View;
  /** The window's own word for the day's main goals; the usual words when left out. */
  readonly primary?: string;
}): JSX.Element {
  const { report, view } = props;
  return (
    <div class="objectives">
      <Group title={primaryTitle(report, props.primary)} goals={report.goals} view={view} />
      <Group title="Limits" goals={report.limits} view={view} />
      <Group title="Bonus" goals={report.bonus} view={view} />
    </div>
  );
}

/**
 * Shown at the start of a day that has objectives (SCR-531): the world's name with the day
 * under it (SCR-982); the clock waits until it closes.
 */
export function ObjectivesPopup(props: {
  readonly title: string;
  readonly day: string;
  readonly report: DayReport;
  readonly onClose: () => void;
}): JSX.Element {
  const dialog = useStartPopupKeys(props.onClose);
  return (
    <div class="play__scrim intro-scrim">
      <div
        ref={dialog}
        tabIndex={-1}
        class="play__dialog intro"
        role="dialog"
        aria-modal="true"
        aria-label={props.day}
      >
        <h2>{props.title}</h2>
        <p class="intro__day">{props.day}</p>
        <ObjectiveList report={props.report} view="asked" />
        <p class="intro__hint">Miss them and the run ends at 5:00 PM.</p>
        <div class="play__pause-actions">
          <Button variant="primary" onClick={props.onClose}>
            Start the day <kbd>Esc</kbd>
          </Button>
        </div>
      </div>
    </div>
  );
}
