import { useState } from "preact/hooks";
import type { JSX } from "preact";
import { Button, Section, StatusPill } from "../../ui";
import type { EditorStore } from "../store";
import { StepNav } from "./StepNav";

/** Step 4 (doc 06 step 6, automatic part): align floors, link stairs and elevators, start desks. */
export function LinkStep({ store }: { readonly store: EditorStore }): JSX.Element {
  const draft = store.draft.value;
  const [unaligned, setUnaligned] = useState<string[] | undefined>();
  if (!draft) return <p class="muted">Add a floor first.</p>;
  const names = new Map(draft.floors.map((f) => [f.id, f.name]));
  const multi = draft.floors.length > 1;
  return (
    <div class="editor-link">
      <Section
        title="Align and link"
        description={
          multi
            ? "Lines the floors up using the stairs and elevator badges they share, links matching stairs and elevators, and marks every hoteling desk as a start desk."
            : "One floor: nothing to align. This still marks every hoteling desk as a start desk."
        }
      >
        <Button
          variant="primary"
          onClick={() => {
            setUnaligned(store.autoLink());
          }}
        >
          Align and link automatically
        </Button>
        {unaligned && unaligned.length > 0 ? (
          <p>
            <StatusPill tone="warn">
              Could not align {unaligned.map((id) => names.get(id) ?? id).join(", ")}
            </StatusPill>{" "}
            <span class="muted">
              Fewer than two matching stairs or elevator badges were found; check the scale.
            </span>
          </p>
        ) : null}
      </Section>
      <Section title="Stairs and elevators">
        {draft.connectors.length === 0 ? (
          <p class="muted">{multi ? "None linked yet." : "Not needed for one floor."}</p>
        ) : (
          <ul class="editor-start__list">
            {draft.connectors.map((c) => (
              <li key={c.id}>
                <input
                  class="ui-input editor-link__name"
                  aria-label="Connector name"
                  value={c.name}
                  maxLength={80}
                  onChange={(e) => {
                    store.renameConnector(c.id, e.currentTarget.value);
                  }}
                />{" "}
                <span class="muted">
                  {c.kind}: {c.stops.map((s) => names.get(s.floorId) ?? s.floorId).join(", ")}
                </span>{" "}
                <Button
                  small
                  variant="ghost"
                  onClick={() => {
                    store.removeConnector(c.id);
                  }}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
        <p class="muted">Start desks: {draft.markers.startDesks.length} (3 or more recommended).</p>
      </Section>
      <StepNav store={store} next="save" nextLabel="Next: save" />
    </div>
  );
}
