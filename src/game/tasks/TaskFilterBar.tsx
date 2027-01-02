import type { JSX } from "preact";
import type { StatusFilter, TaskFilters } from "../../workweek";

const STATUS_OPTIONS: readonly [StatusFilter, string][] = [
  ["open", "Open"],
  ["completed", "Done"],
  ["expired", "Expired"],
  ["all", "All"],
];

/** The search box and, under it, the status filters over the task table. */
export function TaskFilterBar(props: {
  readonly filters: TaskFilters;
  readonly set: (patch: Partial<TaskFilters>) => void;
}): JSX.Element {
  const { filters, set } = props;
  return (
    <div class="ww-tasks__bar" role="group" aria-label="Task filters">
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
    </div>
  );
}
