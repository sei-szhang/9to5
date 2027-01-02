import type { JSX } from "preact";
import type { groupTasks } from "../../workweek";
import { type SortDir, type TaskSort, type WorkWeekRun } from "../../workweek";
import type { Folds } from "./folds";
import { columns } from "./columns";
import { TaskRow } from "./TaskRow";
import { EpicRows } from "./EpicRows";

/** The table itself: the column heads that sort it, then tasks and epics. */
export function TaskTable(props: {
  readonly run: WorkWeekRun;
  readonly groups: ReturnType<typeof groupTasks>;
  readonly sort: { readonly key: TaskSort; readonly dir: SortDir };
  readonly onSort: (key: TaskSort) => void;
  readonly onOpen: (attemptId: string) => void;
  readonly hinted: ReadonlySet<string>;
  readonly folds: Folds;
}): JSX.Element {
  const { run, sort, hinted, folds } = props;
  return (
    <table class="ww-table">
      <thead>
        <tr>
          {columns(run.earnsEp).map(([key, label]) => {
            const on = sort.key === key;
            return (
              <th
                key={key}
                scope="col"
                class={key === "ep" || key === "pp" ? "ww-table__num" : undefined}
                aria-sort={on ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
              >
                <button
                  type="button"
                  class={`ww-table__sort${on ? " is-on" : ""}`}
                  onClick={() => {
                    props.onSort(key);
                  }}
                >
                  {label}
                  <span aria-hidden="true">{on ? (sort.dir === "asc" ? " ▲" : " ▼") : ""}</span>
                </button>
              </th>
            );
          })}
        </tr>
      </thead>
      {props.groups.map((g) =>
        g.kind === "task" ? (
          <tbody key={g.attempt.id}>
            <TaskRow run={run} attempt={g.attempt} onOpen={props.onOpen} hinted={hinted} />
          </tbody>
        ) : (
          <EpicRows
            key={g.view.epic.id}
            run={run}
            group={g}
            onOpen={props.onOpen}
            hinted={hinted}
            folds={folds}
          />
        ),
      )}
    </table>
  );
}
