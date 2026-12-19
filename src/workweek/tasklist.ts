import { deadlineMinute } from "./time";
import type { TaskAttempt } from "./run";
import type { Difficulty, TaskActivity } from "./types";

/** Status filter of the task list. */
export type StatusFilter = "all" | "open" | "abandoned" | "completed";
/** Type filter of the task list. */
export type TypeFilter = "all" | TaskActivity["type"];
/** Sort key of the task list. */
export type TaskSort = "due" | "ep" | "pp";

/** Short label of a task type. */
export const TYPE_LABELS: Readonly<Record<TaskActivity["type"], string>> = {
  talk: "Talk",
  fetch: "Fetch",
  trivia: "Trivia",
  minigame: "Puzzle",
};

/** Difficulty color (also written out as text, so color is never the only cue). */
export const DIFFICULTY_COLORS: Readonly<Record<Difficulty, string>> = {
  easy: "#66bb6a",
  medium: "#ffca28",
  hard: "#ef5350",
};

/** "open" covers active tasks; an expired task counts as abandoned (it was never finished). */
export function statusGroup(a: TaskAttempt): Exclude<StatusFilter, "all"> {
  if (a.status === "active") return "open";
  return a.status === "completed" ? "completed" : "abandoned";
}

/** Reward text: "EP 10 · PP 5–15" (a range, since PP scoring is not implemented yet). */
export function rewardText(a: TaskAttempt): string {
  const { ep, ppMin, ppMax } = a.offer.task.reward;
  return `EP ${String(ep)} · PP ${ppMin === ppMax ? String(ppMax) : `${String(ppMin)}–${String(ppMax)}`}`;
}

/** Fraction (0…1) of the accept-to-deadline span still left at week minute `now`. */
export function timeLeftFraction(a: TaskAttempt, now: number): number {
  const due = deadlineMinute(a.offer.deadline);
  const span = due - a.acceptedAt;
  if (span <= 0) return 0;
  return Math.min(1, Math.max(0, (due - now) / span));
}

/** Filters, then sorts (due soonest first; EP and max PP highest first; ties keep accept order). */
export function arrangeTasks(
  all: readonly TaskAttempt[],
  status: StatusFilter,
  type: TypeFilter,
  sort: TaskSort,
): TaskAttempt[] {
  const kept = all.filter(
    (a) =>
      (status === "all" || statusGroup(a) === status) &&
      (type === "all" || a.offer.task.activity.type === type),
  );
  const key = (a: TaskAttempt): number =>
    sort === "ep"
      ? -a.offer.task.reward.ep
      : sort === "pp"
        ? -a.offer.task.reward.ppMax
        : deadlineMinute(a.offer.deadline);
  return kept
    .map((a, i) => ({ a, i }))
    .sort((x, y) => key(x.a) - key(y.a) || x.i - y.i)
    .map((x) => x.a);
}
