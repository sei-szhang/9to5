import type { JSX } from "preact";
import type { groupTasks } from "../../workweek";
import { type EpicTask, type EpicView, type WorkWeekRun, typeLabel } from "../../workweek";
import type { Folds } from "./folds";
import { TaskRow } from "./TaskRow";
import { columns } from "./columns";
import { MapSymbolIcon } from "../../ui";

/** An epic's heading and, unless folded shut, its tasks. A hint about one of them opens it. */
export function EpicRows(props: {
  readonly run: WorkWeekRun;
  readonly group: Extract<ReturnType<typeof groupTasks>[number], { kind: "epic" }>;
  readonly onOpen: (attemptId: string) => void;
  readonly hinted: ReadonlySet<string>;
  readonly folds: Folds;
}): JSX.Element {
  const { run, group: g, hinted, folds } = props;
  const id = g.view.epic.id;
  const about =
    g.attempts.some((a) => a.status === "active" && hinted.has(a.id)) ||
    g.upcoming.some((t) => hinted.has(t.task.id));
  const open = about || !folds.has(id);
  return (
    <tbody class="ww-epic" data-epic={id}>
      <EpicHeader
        run={run}
        view={g.view}
        open={open}
        onToggle={() => {
          folds.toggle(id);
        }}
      />
      {open
        ? g.attempts.map((a) => (
            <TaskRow key={a.id} run={run} attempt={a} onOpen={props.onOpen} hinted={hinted} />
          ))
        : null}
      {open
        ? g.upcoming.map((t) => (
            <UpcomingRow
              key={t.task.id}
              item={t}
              hinted={hinted.has(t.task.id)}
              paysEp={run.earnsEp}
            />
          ))
        : null}
    </tbody>
  );
}

/**
 * The epic's heading row: name and description, and what finishing it pays under the EP and PP
 * columns, with a check once earned. What it unlocks carries the map legend's padlocks.
 */
function EpicHeader(props: {
  readonly run: WorkWeekRun;
  readonly view: EpicView;
  readonly open: boolean;
  readonly onToggle: () => void;
}): JSX.Element {
  const { epic, tasks, done, stillLocked } = props.view;
  const reward = epic.reward;
  const unlocks = props.run.access.rewardNames(reward?.unlock);
  const complete = done === tasks.length;
  const pays = (v: number | undefined): string =>
    v === undefined ? "" : `${complete ? "✓ " : ""}${String(v)}`;
  const span = columns(props.run.earnsEp).findIndex(([key]) => key === "ep" || key === "pp");
  return (
    <tr class="ww-epic__head">
      <th scope="rowgroup" colSpan={span}>
        <div class="ww-table__task">
          <button
            type="button"
            class="ww-epic__fold"
            aria-expanded={props.open}
            onClick={props.onToggle}
          >
            <span aria-hidden="true">{props.open ? "▾ " : "▸ "}</span>
            <strong>{epic.name}</strong>
          </button>
          <span class="ww-tasks__meta">{epic.description}</span>
          {unlocks.length > 0 ? (
            <span class="ww-tasks__meta">
              <MapSymbolIcon symbol="unlocked" label="Unlocks" /> {unlocks.join(", ")}
            </span>
          ) : null}
          {stillLocked.length > 0 && !complete ? (
            <span class="ww-tasks__meta" data-testid="epic-locked">
              <MapSymbolIcon symbol="locked" label="Still locked after a missed unlock" />{" "}
              {stillLocked.join(", ")}
            </span>
          ) : null}
        </div>
      </th>
      {props.run.earnsEp ? (
        <td class="ww-table__num" data-col="EP">
          {pays(reward?.ep)}
        </td>
      ) : null}
      <td class="ww-table__num" data-col="PP">
        {pays(reward?.pp)}
      </td>
      <td colSpan={2} />
    </tr>
  );
}

/** A task of a started epic that the player has not accepted yet. */
function UpcomingRow(props: {
  readonly item: EpicTask;
  readonly hinted: boolean;
  readonly paysEp: boolean;
}): JSX.Element {
  const { task: t, state, waitingFor, next } = props.item;
  return (
    <tr
      class={`ww-table__row ww-epic__next${props.hinted ? " is-hinted" : ""}`}
      data-epic-task={t.id}
      data-status={state}
    >
      <th scope="row">
        <div class="ww-table__task">
          <strong>{t.title}</strong>
          <span class="ww-tasks__meta">
            {state === "expired" ? null : state === "locked" ? null : `${next}.`}
            {state === "locked" ? (
              <>
                <MapSymbolIcon symbol="locked" label="Requires" /> {waitingFor.join(", ")}
              </>
            ) : null}
          </span>
        </div>
      </th>
      <td>{typeLabel(t.activity)}</td>
      <td>
        <span class="ww-tasks__diff">{t.difficulty}</span>
      </td>
      {props.paysEp ? <td class="ww-table__num">{t.reward.ep}</td> : null}
      <td class="ww-table__num">{t.reward.ppMax}</td>
      <td>{state === "expired" ? "Expired" : "Open"}</td>
      <td />
    </tr>
  );
}
