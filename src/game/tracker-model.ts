import type { DayReport, EpicView, GoalStatus, TaskAttempt } from "../workweek";

/** A task or epic as the on-screen tracker names it (SCR-1030). */
export interface TrackerTask {
  readonly key: string;
  readonly name: string;
  readonly kind: "epic" | "task";
  /** A task listed under its epic. */
  readonly nested: boolean;
}

/** Open tasks: the accepted ones neither finished nor given up. */
export function openTaskCount(attempts: Iterable<TaskAttempt>): number {
  return [...attempts].filter((a) => a.status === "active").length;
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
  const open = epics.filter((v) => v.done < v.tasks.length);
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
