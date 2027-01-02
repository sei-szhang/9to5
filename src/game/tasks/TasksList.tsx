import type { JSX } from "preact";
import { AssistBar, FutureLine, type TaskHint } from "../AssistBar";
import { HintPopup, useTaskHint } from "../TaskHint";
import { ObjectiveList } from "../Objectives";
import { weekdayName } from "../Scorecard";
import { useState } from "preact/hooks";
import {
  arrangeTasks,
  groupTasks,
  DEFAULT_DIR,
  NO_FILTERS,
  type SortDir,
  type TaskFilters,
  type TaskSort,
  type WorkWeekRun,
} from "../../workweek";
import { useRun } from "../ww-hooks";
import { useFolds } from "./folds";
import { TaskFilterBar } from "./TaskFilterBar";
import { TaskTable } from "./TaskTable";

/**
 * Above the task table: the day's objectives, with auto play and Hint at the right of their
 * heading (SCR-1783).
 */
function TaskListTop(props: {
  readonly run: WorkWeekRun;
  readonly onHint: (hint: TaskHint) => void;
}): JSX.Element {
  const { run } = props;
  const day = Math.floor(run.now / 1440);
  const report = run.dayReport(day);
  return (
    <section class="ww-objectives" aria-label="Today's objectives">
      <div class="ww-objectives__head">
        {report ? <h3 class="ww-cal__heading">{weekdayName(day)} objectives</h3> : null}
        <AssistBar run={run} onHint={props.onHint} />
      </div>
      {report ? (
        <>
          <ObjectiveList report={report} view="progress" primary="Primary" />
          <hr class="ww-objectives__rule" />
        </>
      ) : null}
    </section>
  );
}

/**
 * Task table: click a column header to sort (again to reverse), a search box and quick filters
 * for status. Open tasks come first, soonest due first, until the player chooses.
 */
export function TasksList(props: {
  readonly run: WorkWeekRun;
  readonly onOpen: (attemptId: string) => void;
}): JSX.Element {
  const { run } = props;
  useRun(run);
  const [filters, setFilters] = useState<TaskFilters>({ ...NO_FILTERS, status: "open" });
  const [sort, setSort] = useState<{ key: TaskSort; dir: SortDir }>({ key: "due", dir: "asc" });
  const all = [...run.attempts.values()];
  const folds = useFolds(run);
  const hint = useTaskHint(() => {
    setFilters({ ...NO_FILTERS, status: "open" });
  });
  const today = (
    <>
      <TaskListTop run={run} onHint={hint.give} />
      {hint.popup === undefined ? null : <HintPopup text={hint.popup} onClose={hint.dismiss} />}
    </>
  );
  if (all.length === 0) return today;
  const shown = arrangeTasks(all, filters, sort.key, sort.dir);
  const groups = groupTasks(all, shown, run.epics(), filters);
  const set = (patch: Partial<TaskFilters>): void => {
    setFilters({ ...filters, ...patch });
  };
  const choose = (key: TaskSort): void => {
    setSort(
      sort.key === key
        ? { key, dir: sort.dir === "asc" ? "desc" : "asc" }
        : { key, dir: DEFAULT_DIR[key] },
    );
  };
  return (
    <div class="ww-tasklist" ref={hint.list}>
      {today}
      <FutureLine run={run} />
      <TaskFilterBar filters={filters} set={set} />
      {groups.length === 0 ? <p class="computer__note">No tasks match these filters.</p> : null}
      {groups.length > 0 ? (
        <TaskTable
          run={run}
          groups={groups}
          sort={sort}
          onSort={choose}
          onOpen={props.onOpen}
          hinted={hint.ids}
          folds={folds}
        />
      ) : null}
    </div>
  );
}
