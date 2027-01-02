import type {
  CalendarEntry,
  DayReport,
  EpicView,
  GoalStatus,
  TaskAttempt,
  WorkWeekRun,
} from "../workweek";

/** A task or epic as the on-screen tracker names it (SCR-1030). */
export interface TrackerTask {
  readonly key: string;
  readonly name: string;
  readonly kind: "epic" | "task";
  /** A task listed under its epic. */
  readonly nested: boolean;
}

/**
 * Whether an open task is played from the Tasks window: a quiz, game or Sudoku with no place to
 * go to. A meeting's task is played in the meeting (SCR-2422).
 */
export function waitsInTasks(run: Pick<WorkWeekRun, "placeToGo">, a: TaskAttempt): boolean {
  return (
    a.status === "active" &&
    !a.id.startsWith("meeting:") &&
    (a.trivia !== undefined || a.sudoku !== undefined || a.game !== undefined) &&
    run.placeToGo(a) === undefined
  );
}

/** True while some task waits in the Tasks window: the Menu's "!" on Tasks. */
export function needsTasksWindow(run: Pick<WorkWeekRun, "attempts" | "placeToGo">): boolean {
  return [...run.attempts.values()].some((a) => waitsInTasks(run, a));
}

/** A meeting on the calendar is starting and the player is not in it yet. */
export function meetingStarting(e: CalendarEntry): boolean {
  return e.status === "starting" && e.state.attendance === "none";
}

/** Open epics, each with its open tasks under it, then the open tasks of no epic. */
export function trackerTasks(
  attempts: Iterable<TaskAttempt>,
  epics: readonly EpicView[],
): TrackerTask[] {
  const active = [...attempts].filter((a) => a.status === "active");
  const row = (a: TaskAttempt, nested: boolean): TrackerTask => ({
    key: a.id,
    name: a.offer.task.title,
    kind: "task",
    nested,
  });
  const open = epics.filter((v) =>
    v.tasks.some((t) => t.state !== "done" && t.state !== "expired"),
  );
  const under = (id: string | undefined): boolean => open.some((v) => v.epic.id === id);
  return [
    ...open.flatMap((v): TrackerTask[] => [
      { key: `epic:${v.epic.id}`, name: v.epic.name, kind: "epic", nested: false },
      ...active.filter((a) => a.offer.task.epicId === v.epic.id).map((a) => row(a, true)),
    ]),
    ...active.filter((a) => !under(a.offer.task.epicId)).map((a) => row(a, false)),
  ];
}

/** The day's goals, and the limits only once one is broken; bonus goals stay in the task list. */
export function trackerGoals(report: DayReport | undefined): readonly GoalStatus[] {
  if (!report) return [];
  return [...report.goals, ...report.limits.filter((l) => !l.met)];
}
