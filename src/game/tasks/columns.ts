import type { TaskSort } from "../../workweek";

const COLUMNS: readonly [TaskSort, string][] = [
  ["task", "Task"],
  ["type", "Type"],
  ["difficulty", "Difficulty"],
  ["ep", "EP"],
  ["pp", "PP"],
  ["status", "Status"],
  ["due", "Due"],
];

/** The task table's columns: EP only where the run pays it (SCR-1962). */
export const columns = (paysEp: boolean): readonly [TaskSort, string][] =>
  paysEp ? COLUMNS : COLUMNS.filter(([key]) => key !== "ep");
