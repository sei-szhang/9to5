import type { JSX } from "preact";
import {
  TYPE_LABELS,
  type DifficultyFilter,
  type StatusFilter,
  type TaskActivity,
  type TaskFilters,
  type TypeFilter,
} from "../../workweek";

const STATUS_OPTIONS: readonly [StatusFilter, string][] = [
  ["open", "Open"],
  ["completed", "Done"],
  ["abandoned", "Abandoned"],
  ["all", "All"],
];

const TYPE_OPTIONS: readonly [TypeFilter, string][] = [
  ["all", "All types"],
  ...(Object.entries(TYPE_LABELS) as [TaskActivity["type"], string][]),
];

const DIFFICULTY_OPTIONS: readonly [DifficultyFilter, string][] = [
  ["all", "Any difficulty"],
  ["easy", "Easy"],
  ["medium", "Medium"],
  ["hard", "Hard"],
  ["extreme", "Extreme"],
];

/** The quick filters over the task table. */
export function TaskFilterBar(props: {
  readonly filters: TaskFilters;
  readonly set: (patch: Partial<TaskFilters>) => void;
}): JSX.Element {
  const { filters, set } = props;
  return (
    <div class="ww-tasks__bar" role="group" aria-label="Task filters">
      {STATUS_OPTIONS.map(([v, label]) => (
        <button
          key={v}
          type="button"
          class={`ww-chip${filters.status === v ? " ww-chip--on" : ""}`}
          aria-pressed={filters.status === v}
          onClick={() => {
            set({ status: v });
          }}
        >
          {label}
        </button>
      ))}
      <select
        aria-label="Task type"
        value={filters.type}
        onChange={(e) => {
          set({ type: e.currentTarget.value as TypeFilter });
        }}
      >
        {TYPE_OPTIONS.map(([v, label]) => (
          <option key={v} value={v}>
            {label}
          </option>
        ))}
      </select>
      <select
        aria-label="Task difficulty"
        value={filters.difficulty}
        onChange={(e) => {
          set({ difficulty: e.currentTarget.value as DifficultyFilter });
        }}
      >
        {DIFFICULTY_OPTIONS.map(([v, label]) => (
          <option key={v} value={v}>
            {label}
          </option>
        ))}
      </select>
      <input
        type="search"
        class="ww-tasks__search"
        aria-label="Search tasks"
        placeholder="Search"
        value={filters.text}
        onKeyDown={(e) => {
          // Typing must not trigger game hotkeys (T closes this panel).
          e.stopPropagation();
        }}
        onInput={(e) => {
          set({ text: e.currentTarget.value });
        }}
      />
    </div>
  );
}
