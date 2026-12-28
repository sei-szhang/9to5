import type { JSX } from "preact";
import { needText, type WorkWeekRun } from "../workweek";
import { ObjectiveBar } from "./ObjectiveBar";
import { trackerGoals, trackerTasks, type TrackerTask } from "./tracker-model";
import { useRun } from "./ww-hooks";
import "./tracker.css";

const MARKS: Readonly<Record<TrackerTask["kind"], string>> = { epic: "★", task: "◇" };

/**
 * Today's objectives as bars and the open epics and tasks by name, under the character (SCR-1030).
 * Clicking it opens the task list.
 */
export function Tracker(props: {
  readonly run: WorkWeekRun;
  readonly onOpen: () => void;
}): JSX.Element | null {
  const { run } = props;
  useRun(run);
  const report = run.dayReport(Math.floor(run.now / 1440));
  const goals = trackerGoals(report);
  const tasks = trackerTasks(run.attempts.values(), run.epics());
  if (goals.length === 0 && tasks.length === 0) return null;
  return (
    <button type="button" class="tracker" aria-label="Open tasks" onClick={props.onOpen}>
      {goals.length > 0 ? <span class="tracker__head">Objectives</span> : null}
      {report && report.need < report.goals.length ? (
        <span class="tracker__need">{needText(report.need, report.goals.length)}</span>
      ) : null}
      {goals.map((g, i) => (
        <ObjectiveBar
          key={i}
          meter={g.meter}
          state={g.met ? "met" : report?.limits.includes(g) ? "missed" : undefined}
        />
      ))}
      {tasks.length > 0 ? <span class="tracker__head">{run.words.apps.tasks}</span> : null}
      {tasks.map((t) => (
        <span key={t.key} class={`tracker__task is-${t.kind}${t.nested ? " is-nested" : ""}`}>
          <span aria-hidden="true">{MARKS[t.kind]}</span>
          <span class="tracker__name">{t.name}</span>
        </span>
      ))}
    </button>
  );
}
