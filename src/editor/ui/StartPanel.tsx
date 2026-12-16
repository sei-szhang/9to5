import { useEffect, useState } from "preact/hooks";
import type { JSX } from "preact";
import type { BlueprintFolderPort, BuildingSpec, BuildingSummary } from "../../core";
import { Button, Field, Section, TextInput } from "../../ui";
import type { EditorStore } from "../store";

/** Buildings the editor can start from, supplied by the app. */
export interface EditorSources {
  /** Bundled presets (read-only; copied on use, FR-EDT-11). */
  readonly presets: readonly {
    readonly id: string;
    readonly name: string;
    readonly description: string;
  }[];
  readonly loadPreset: (id: string) => BuildingSpec;
  readonly listSaved: () => Promise<BuildingSummary[]>;
  readonly loadSaved: (id: string) => Promise<BuildingSpec>;
  /** Remembered folder of screenshots (SCR-013). */
  readonly blueprints: BlueprintFolderPort;
}

/** First screen of the editor: new building, copy a preset, or open a saved building. */
export function StartPanel({
  store,
  sources,
}: {
  readonly store: EditorStore;
  readonly sources: EditorSources;
}): JSX.Element {
  const [name, setName] = useState("");
  const [saved, setSaved] = useState<BuildingSummary[]>([]);
  useEffect(() => {
    void sources.listSaved().then(setSaved, () => {
      setSaved([]);
    });
  }, [sources]);
  return (
    <div class="screen screen--narrow editor-start">
      <Section
        title="New building from floor plans"
        description="Add one screenshot per floor. 9to5 finds the walls, doors, rooms and badges; you check the labels and the scale, link the floors, and save."
      >
        <Field id="building-name" label="Building name">
          <TextInput id="building-name" value={name} onInput={setName} placeholder="HQ" />
        </Field>
        <Button
          variant="primary"
          onClick={() => {
            store.start(name);
          }}
        >
          Start
        </Button>
      </Section>
      <Section
        title="Copy a preset"
        description="Saves an editable copy of a bundled building as your own."
      >
        <ul class="editor-start__list">
          {sources.presets.map((p) => (
            <li key={p.id}>
              <Button
                small
                onClick={() => {
                  void store.copyPreset(sources.loadPreset(p.id));
                }}
              >
                Copy
              </Button>{" "}
              <strong>{p.name}</strong> <span class="muted">{p.description}</span>
            </li>
          ))}
        </ul>
      </Section>
      {saved.length > 0 ? (
        <Section title="Edit a saved building">
          <ul class="editor-start__list">
            {saved.map((b) => (
              <li key={b.id}>
                <Button
                  small
                  onClick={() => {
                    void sources.loadSaved(b.id).then((s) => {
                      store.open(s);
                    });
                  }}
                >
                  Open
                </Button>{" "}
                <strong>{b.name}</strong>{" "}
                <span class="muted">
                  {b.floorCount} floors · saved {b.updatedAt.slice(0, 10)}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </div>
  );
}
