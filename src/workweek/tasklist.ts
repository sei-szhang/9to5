import { assertNever } from "../core";
import { gameLabel } from "./minigames";
import { deadlineMinute } from "./time";
import type { EpicTask, EpicView, TaskAttempt } from "./run/types";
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
  minigame: "Minigame",
};

/** The type as shown on a task: minigames add which game it is (SCR-500). */
export function typeLabel(activity: TaskActivity): string {
  const type = TYPE_LABELS[activity.type];
  return activity.type === "minigame" ? `${type} · ${gameLabel(activity.gameType)}` : type;
}

/** Type label color (the text is always written out, so color is never the only cue). */
export const TYPE_COLORS: Readonly<Record<TaskActivity["type"], string>> = {
  talk: "#0277bd",
  fetch: "#7b1fa2",
  trivia: "#a14f00",
  minigame: "#00695c",
};

/** Status label color by the attempt's state. */
export const STATUS_COLORS: Readonly<Record<TaskAttempt["status"], string>> = {
  active: "#0277bd",
  completed: "#2e7d32",
  abandoned: "#616161",
  expired: "#616161",
};

/** Difficulty color (also written out as text, so color is never the only cue). */
export const DIFFICULTY_COLORS: Readonly<Record<Difficulty, string>> = {
  easy: "#2e7d32",
  medium: "#8a6100",
  hard: "#c62828",
  extreme: "#6a1b9a",
};

/** "open" covers active tasks; an expired task counts as abandoned (it was never finished). */
function statusGroup(a: TaskAttempt): Exclude<StatusFilter, "all"> {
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

const DIFFICULTY_RANK: Readonly<Record<Difficulty, number>> = {
  easy: 0,
  medium: 1,
  hard: 2,
  extreme: 3,
};
const STATUS_RANK: Readonly<Record<TaskAttempt["status"], number>> = {
  active: 0,
  completed: 1,
  abandoned: 2,
  expired: 2,
};

/** Whether a task passes all quick filters. */
function matchesFilters(a: TaskAttempt, f: TaskFilters): boolean {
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
    return assertNever(sort);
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

/** A row block of the task table: a task on its own, or an epic with its tasks under it. */
export type TaskGroup =
  | { readonly kind: "task"; readonly attempt: TaskAttempt }
  | {
      readonly kind: "epic";
      readonly view: EpicView;
      /** The epic's accepted tasks that pass the filters, in table order. */
      readonly attempts: readonly TaskAttempt[];
      /** Its tasks not accepted yet that pass the filters, in chain order. */
      readonly upcoming: readonly EpicTask[];
    };

/** Whether a task not accepted yet passes the filters: it counts as open, never as finished. */
function upcomingMatches(t: EpicTask, f: TaskFilters): boolean {
  const text = f.text.trim().toLowerCase();
  return (
    (f.status === "all" || f.status === "open") &&
    (f.type === "all" || t.task.activity.type === f.type) &&
    (f.difficulty === "all" || t.task.difficulty === f.difficulty) &&
    (text === "" || t.task.title.toLowerCase().includes(text))
  );
}

/**
 * Nests the filtered and sorted `shown` attempts under their epics (SCR-242). An epic stands where
 * its first shown task would; one with only upcoming tasks to show comes last.
 */
export function groupTasks(
  all: readonly TaskAttempt[],
  shown: readonly TaskAttempt[],
  epics: readonly EpicView[],
  filters: TaskFilters,
): TaskGroup[] {
  const upcoming = (v: EpicView): EpicTask[] =>
    v.tasks.filter(
      (t) =>
        (t.state === "open" || t.state === "locked") &&
        // An abandoned or expired attempt already has a row of its own.
        !all.some((a) => a.offer.task.id === t.task.id) &&
        upcomingMatches(t, filters),
    );
  const out: TaskGroup[] = [];
  const placed = new Set<string>();
  const add = (view: EpicView): void => {
    placed.add(view.epic.id);
    const attempts = shown.filter((a) => a.offer.task.epicId === view.epic.id);
    const rest = upcoming(view);
    if (attempts.length + rest.length > 0)
      out.push({ kind: "epic", view, attempts, upcoming: rest });
  };
  for (const attempt of shown) {
    const view = epics.find((v) => v.epic.id === attempt.offer.task.epicId);
    if (!view) out.push({ kind: "task", attempt });
    else if (!placed.has(view.epic.id)) add(view);
  }
  for (const view of epics) if (!placed.has(view.epic.id)) add(view);
  return out;
}
