import type { JSX } from "preact";
import type { Blueprint } from "../../plan";

/** A start room: floor and space id. */
export interface StartRoom {
  readonly floorId: string;
  readonly roomId: string;
}

/**
 * Filterable list of every space (floor, id, kind, label, name) to pick a test start room. A filter
 * that is exactly one space id shows that space only, so `f1-r1` does not also list `f1-r10`.
 */
export function StartPicker(props: {
  readonly plan: Blueprint;
  readonly value: StartRoom | undefined;
  readonly onChange: (room: StartRoom) => void;
  readonly filter: string;
  readonly onFilter: (filter: string) => void;
}): JSX.Element {
  const { filter } = props;
  const rows = props.plan.floors.flatMap((f) =>
    f.spaces.map((s) => ({
      floorId: f.id,
      floorName: f.label,
      s,
      text: [f.id, f.label, s.id, s.kind, s.label, s.description, s.type].join(" ").toLowerCase(),
    })),
  );
  const words = filter.toLowerCase().split(/\s+/).filter(Boolean);
  const exact = rows.filter((r) => r.s.id === filter.trim());
  const shown =
    exact.length > 0 ? exact : rows.filter((r) => words.every((w) => r.text.includes(w)));
  return (
    <div class="fp-picker">
      <input
        type="search"
        placeholder="Filter by floor, id, kind, label, name…"
        value={filter}
        onInput={(e) => {
          props.onFilter(e.currentTarget.value);
        }}
        aria-label="Filter start rooms"
      />
      <div class="fp-picker__list" role="listbox" aria-label="Start room">
        <table>
          <thead>
            <tr>
              <th>Floor</th>
              <th>Id</th>
              <th>Kind</th>
              <th>Label</th>
              <th>Name</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const selected = props.value?.floorId === r.floorId && props.value.roomId === r.s.id;
              return (
                <tr
                  key={`${r.floorId}/${r.s.id}`}
                  role="option"
                  aria-selected={selected}
                  class={selected ? "fp-picker__row--selected" : undefined}
                  onClick={() => {
                    props.onChange({ floorId: r.floorId, roomId: r.s.id });
                  }}
                >
                  <td>{r.floorName}</td>
                  <td>{r.s.id}</td>
                  <td>{r.s.kind}</td>
                  <td>{r.s.label}</td>
                  <td>{r.s.description}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
