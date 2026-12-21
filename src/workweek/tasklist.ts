import { deadlineMinute } from "./time";
import type { TaskAttempt } from "./run";
import type { Difficulty, TaskActivity, TaskDefinition } from "./types";

/** Status filter of the task list. */
export type StatusFilter = "all" | "open" | "abandoned" | "completed";
/** Type filter of the task list. */
export type TypeFilter = "all" | TaskActivity["type"];
/** Difficulty filter of the task list. */
export type DifficultyFilter = "all" | Difficulty;
/** Sortable columns of the task table. */
export type TaskSort = "task" | "type" | "difficulty" | "ep" | "pp" | "status" | "due";
/** Sort direction. */
export type SortDir = "asc" | "desc";
/** Quick filters of the task table; a task must match all of them. */
export interface TaskFilters {
  readonly status: StatusFilter;
  readonly type: TypeFilter;
  readonly difficulty: DifficultyFilter;
  /** Case-insensitive text found in the title or the origin; empty matches all. */
  readonly text: string;
}
/** The filters that show everything. */
export const NO_FILTERS: TaskFilters = { status: "all", type: "all", difficulty: "all", text: "" };
/** The direction a column starts in when first chosen: soonest and easiest first, richest first. */
export const DEFAULT_DIR: Readonly<Record<TaskSort, SortDir>> = {
  task: "asc",
  type: "asc",
  difficulty: "asc",
  ep: "desc",
  pp: "desc",
  status: "asc",
  due: "asc",
};

/** Short label of a task type. */
export const TYPE_LABELS: Readonly<Record<TaskActivity["type"], string>> = {
  talk: "Talk",
  fetch: "Fetch",
  trivia: "Trivia",
  minigame: "Puzzle",
};

/** Type label color (the text is always written out, so color is never the only cue). */
export const TYPE_COLORS: Readonly<Record<TaskActivity["type"], string>> = {
  talk: "#4fc3f7",
  fetch: "#ba68c8",
  trivia: "#ffb74d",
  minigame: "#4db6ac",
};

/** Status label color by the attempt's state. */
export const STATUS_COLORS: Readonly<Record<TaskAttempt["status"], string>> = {
  active: "#4fc3f7",
  completed: "#66bb6a",
  abandoned: "#9e9e9e",
  expired: "#ef5350",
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

/** Reward text: "EP 10 · PP 5–15" (a range, since PP scales with quality; may start below zero). */
export function rewardText(a: TaskAttempt): string {
  const { ep, ppMin, ppMax } = a.offer.task.reward;
  const pp =
    ppMin === ppMax
      ? String(ppMax)
      : ppMin < 0
        ? `${String(ppMin)} to ${String(ppMax)}`
        : `${String(ppMin)}–${String(ppMax)}`;
  return `EP ${String(ep)} · PP ${pp}`;
}

/** Game minutes left until the deadline at week minute `now` (zero once due). */
export function minutesLeft(a: TaskAttempt, now: number): number {
  return Math.max(0, deadlineMinute(a.offer.deadline) - now);
}

const DIFFICULTY_RANK: Readonly<Record<Difficulty, number>> = { easy: 0, medium: 1, hard: 2 };
const STATUS_RANK: Readonly<Record<TaskAttempt["status"], number>> = {
  active: 0,
  completed: 1,
  abandoned: 2,
  expired: 3,
};

/** Whether a task passes all quick filters. */
export function matchesFilters(a: TaskAttempt, f: TaskFilters): boolean {
  const text = f.text.trim().toLowerCase();
  return (
    (f.status === "all" || statusGroup(a) === f.status) &&
    (f.type === "all" || a.offer.task.activity.type === f.type) &&
    (f.difficulty === "all" || a.offer.task.difficulty === f.difficulty) &&
    (text === "" ||
      a.offer.task.title.toLowerCase().includes(text) ||
      (a.offer.origin ?? "").toLowerCase().includes(text))
  );
}

/**
 * Filters, then sorts by one column. Ties keep accept order, whatever the direction, so a repeated
 * click reverses only the column's own order.
 */
export function arrangeTasks(
  all: readonly TaskAttempt[],
  filters: TaskFilters,
  sort: TaskSort,
  dir: SortDir = DEFAULT_DIR[sort],
): TaskAttempt[] {
  const t = (a: TaskAttempt): TaskDefinition => a.offer.task;
  const key = (a: TaskAttempt): number | string => {
    switch (sort) {
      case "task":
        return t(a).title.toLowerCase();
      case "type":
        return TYPE_LABELS[t(a).activity.type];
      case "difficulty":
        return DIFFICULTY_RANK[t(a).difficulty];
      case "ep":
        return t(a).reward.ep;
      case "pp":
        return t(a).reward.ppMax;
      case "status":
        return STATUS_RANK[a.status];
      case "due":
        return deadlineMinute(a.offer.deadline);
    }
  };
  const sign = dir === "asc" ? 1 : -1;
  const cmp = (x: number | string, y: number | string): number =>
    typeof x === "string" && typeof y === "string" ? x.localeCompare(y) : Number(x) - Number(y);
  return all
    .filter((a) => matchesFilters(a, filters))
    .map((a, i) => ({ a, i }))
    .sort((x, y) => sign * cmp(key(x.a), key(y.a)) || x.i - y.i)
    .map((x) => x.a);
}
