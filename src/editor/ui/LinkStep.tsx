import { useState } from "preact/hooks";
import type { JSX } from "preact";
import { Button, Section, StatusPill } from "../../ui";
import type { EditorStore } from "../store";
import { PlanView } from "./PlanView";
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
        <p class="muted">
          Start points: {draft.markers.startDesks.length}. Play starts at one of them, picked at
          random.
        </p>
      </Section>
      <PlanSection store={store} />
      <StepNav store={store} next="save" nextLabel="Next: save" />
    </div>
  );
}

/** Click-on-the-plan tools (issue #36): place start points, link stairs and elevators. */
function PlanSection({ store }: { readonly store: EditorStore }): JSX.Element | null {
  const draft = store.draft.value;
  const [floorId, setFloorId] = useState<string | undefined>();
  const [mode, setMode] = useState<"start" | "link">("start");
  const [status, setStatus] = useState("");
  if (!draft) return null;
  const floor = draft.floors.find((f) => f.id === floorId) ?? draft.floors[0];
  if (!floor) return null;
  return (
    <Section
      title="Place on the plan"
      description={
        mode === "start"
          ? "Click inside the building to add a start point; click a blue start point to remove it. Points you add replace the automatic ones."
          : "Click a stairs or elevator (purple marks, or anywhere inside the building), then where it lands on another floor. Linked stops show their name."
      }
    >
      <p>
        {draft.floors.map((f) => (
          <Button
            key={f.id}
            small
            variant={f.id === floor.id ? "primary" : "ghost"}
            onClick={() => {
              setFloorId(f.id);
            }}
          >
            {f.name}
          </Button>
        ))}
      </p>
      <ModeButtons
        store={store}
        mode={mode}
        onMode={(m) => {
          setMode(m);
          setStatus("");
        }}
      />
      {status ? <p class="muted">{status}</p> : null}
      <PlanView
        floor={floor}
        markers={draft.markers}
        connectors={draft.connectors}
        pending={store.pendingLink.value}
        onClick={(p, radiusPx) => {
          if (mode === "start") {
            setStatus(store.toggleStartPoint(floor.id, p));
            return;
          }
          setStatus(store.linkClick(floor.id, p, radiusPx));
          // After the first pick, move on to the next floor so its match can be clicked.
          if (store.pendingLink.value?.floorId === floor.id) {
            const i = draft.floors.indexOf(floor);
            const next = draft.floors[i + 1] ?? draft.floors[i - 1];
            if (next) setFloorId(next.id);
          }
        }}
      />
    </Section>
  );
}

/** Start points / Link mode switch and the Clear start points button. */
function ModeButtons({
  store,
  mode,
  onMode,
}: {
  readonly store: EditorStore;
  readonly mode: "start" | "link";
  readonly onMode: (mode: "start" | "link") => void;
}): JSX.Element | null {
  const draft = store.draft.value;
  if (!draft) return null;
  return (
    <p>
      <Button
        small
        variant={mode === "start" ? "primary" : "ghost"}
        onClick={() => {
          onMode("start");
        }}
      >
        Start points
      </Button>{" "}
      <Button
        small
        variant={mode === "link" ? "primary" : "ghost"}
        onClick={() => {
          onMode("link");
        }}
      >
        Link stairs and elevators
      </Button>{" "}
      <Button
        small
        variant="ghost"
        onClick={() => {
          store.run(
            { type: "markers", markers: { ...draft.markers, startDesks: [] } },
            "Clear start points",
          );
        }}
      >
        Clear start points
      </Button>
    </p>
  );
}
