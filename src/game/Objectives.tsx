import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { Button } from "../ui";
import { needText, type DayReport, type GoalStatus } from "../workweek";
import { isKey } from "./keybindings";

/** How a day's objectives are shown: what is asked, or also where the player stands. */
type View = "asked" | "progress" | "result";

function Row(props: { readonly goal: GoalStatus; readonly view: View }): JSX.Element {
  const { goal, view } = props;
  const mark = goal.met ? (view === "result" ? "Met" : "On track") : "Not met";
  return (
    <li class={view !== "asked" ? (goal.met ? "is-met" : "is-missed") : undefined}>
      <span class="objectives__text">
        {goal.text}
        {goal.ep !== undefined ? ` (+${String(goal.ep)} EP)` : ""}
      </span>
      {view === "asked" ? null : (
        <span class="objectives__state">
          {goal.met ? "✓ " : "✗ "}
          {mark} · now {goal.current}, target {goal.target}
        </span>
      )}
    </li>
  );
}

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
          <Row key={i} goal={g} view={props.view} />
        ))}
      </ul>
    </>
  );
}

/** The goals, limits and bonus goals of one day. */
export function ObjectiveList(props: {
  readonly report: DayReport;
  readonly view: View;
}): JSX.Element {
  const { report, view } = props;
  return (
    <div class="objectives">
      <Group title={needText(report.need, report.goals.length)} goals={report.goals} view={view} />
      {report.carried > 0 ? (
        <p class="muted">
          {report.carried} PP carried over from yesterday is already off the PP goal.
        </p>
      ) : null}
      <Group title="Limits for the whole day" goals={report.limits} view={view} />
      <Group title="Bonus (optional)" goals={report.bonus} view={view} />
    </div>
  );
}

/**
 * Shown at the start of a day that has objectives (SCR-531), headed by the day alone (SCR-792);
 * the clock waits until it closes.
 */
export function ObjectivesPopup(props: {
  readonly day: string;
  readonly report: DayReport;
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
  const title = props.day;
  return (
    <div class="play__scrim intro-scrim">
      <div class="play__dialog intro" role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>
        <ObjectiveList report={props.report} view="asked" />
        <p class="intro__hint">Miss them and the run ends at 17:00. Press T to check on them.</p>
        <div class="play__pause-actions">
          <Button variant="primary" onClick={props.onClose} autoFocus>
            Start the day <kbd>Enter</kbd>
          </Button>
        </div>
      </div>
    </div>
  );
}
