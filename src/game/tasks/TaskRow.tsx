import type { JSX } from "preact";
import {
  DIFFICULTY_COLORS,
  rewardText,
  minutesLeft,
  STATUS_COLORS,
  TYPE_COLORS,
  formatTimeLeft,
  formatDeadline,
  type TaskAttempt,
  type WorkWeekRun,
  typeLabel,
} from "../../workweek";
import { askQuestion } from "../ask";
import { objective, attemptStatus } from "./task-text";

/** The way into an active quiz or game from its row. */
function OpenTask({
  run,
  attempt: a,
  onOpen,
}: Omit<Parameters<typeof TaskRow>[0], "hinted">): JSX.Element {
  // A quiz is asked right over the list; elsewhere the row opens its window, which says where.
  const askHere = a.trivia !== undefined && run.placeToGo(a) === undefined;
  return (
    <button
      type="button"
      class="computer__button"
      onClick={() => {
        if (askHere) askQuestion({ kind: "trivia", attemptId: a.id });
        else onOpen(a.id);
      }}
    >
      {askHere ? "Start" : "Open"}
    </button>
  );
}

/** A task's row: it flashes while a hint is about it and it is still open (SCR-1563). */
function rowClass(a: TaskAttempt, hinted: ReadonlySet<string>): string {
  return `ww-table__row${a.status === "active" && hinted.has(a.id) ? " is-hinted" : ""}`;
}

/** One accepted task in the table. */
export function TaskRow(props: {
  readonly run: WorkWeekRun;
  readonly attempt: TaskAttempt;
  readonly onOpen: (attemptId: string) => void;
  /** The rows a hint is about: an open one among them flashes (SCR-1563). */
  readonly hinted: ReadonlySet<string>;
}): JSX.Element {
  const { run, attempt: a } = props;
  const t = a.offer.task;
  const unlocks = run.access.rewardNames(t.reward.unlock);
  const desk = a.trivia !== undefined || a.sudoku !== undefined || a.game !== undefined;
  const fallback = a.offer.source === "mail" ? run.words.apps.inbox : "An NPC";
  const from = a.offer.origin !== undefined && a.offer.origin !== "" ? a.offer.origin : fallback;
  const pp = rewardText(a).split(" · PP ")[1] ?? "";
  const color = (c: string): { color: string; borderColor: string } => {
    const lifted = `color-mix(in srgb, ${c}, white var(--label-lift))`;
    return { color: lifted, borderColor: lifted };
  };
  return (
    <tr class={rowClass(a, props.hinted)} data-task={a.id} data-status={a.status}>
      <th scope="row">
        <div class="ww-table__task">
          <strong>{t.title}</strong>
          <span class="ww-tasks__meta">From {from}</span>
          {a.status === "active" ? <span class="ww-tasks__meta">{objective(a, run)}</span> : null}
          {unlocks.length > 0 ? (
            <span class="ww-tasks__meta">
              {a.status !== "completed"
                ? "Unlocks"
                : a.quality === 1
                  ? "Unlocked"
                  : "Did not unlock"}{" "}
              {unlocks.join(", ")}
            </span>
          ) : null}
          {a.status === "active" && desk ? <OpenTask {...props} /> : null}
        </div>
      </th>
      <td>
        <span class="ww-label" style={color(TYPE_COLORS[t.activity.type])}>
          {typeLabel(t.activity)}
        </span>
      </td>
      <td>
        <span class="ww-tasks__diff" style={color(DIFFICULTY_COLORS[t.difficulty])}>
          {t.difficulty}
        </span>
      </td>
      {run.earnsEp ? <td class="ww-table__num">{t.reward.ep}</td> : null}
      <td class="ww-table__num">{pp}</td>
      <td>
        <span class="ww-label" style={color(STATUS_COLORS[a.status])}>
          {attemptStatus(a)}
        </span>
      </td>
      <td>
        {formatDeadline(a.offer.deadline)}
        {a.status === "active" ? (
          <span class="ww-tasks__meta">{formatTimeLeft(minutesLeft(a, run.now))} left</span>
        ) : null}
      </td>
    </tr>
  );
}
