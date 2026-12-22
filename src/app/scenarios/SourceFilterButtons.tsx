import type { JSX } from "preact";
import { SOURCE_FILTERS, type SourceFilter } from "./badges";

/** The All / Test / Premade / User quick filters of the Play lobby and the Scenario Inspector. */
export function SourceFilterButtons(props: {
  readonly filter: SourceFilter;
  readonly onChange: (f: SourceFilter) => void;
}): JSX.Element {
  return (
    <div class="scn-filters" role="group" aria-label="Show scenarios">
      {SOURCE_FILTERS.map((f) => (
        <button
          key={f.id}
          type="button"
          class={`ui-button${props.filter === f.id ? " ui-button--primary" : ""}`}
          aria-pressed={props.filter === f.id}
          onClick={() => {
            props.onChange(f.id);
          }}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}
