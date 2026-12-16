import { useState } from "preact/hooks";
import type { JSX } from "preact";
import { Button, Section } from "../../ui";
import type { EditorFloor } from "../model/draft";
import type { EditorStore } from "../store";
import { StepNav } from "./StepNav";
import type { EditorSources } from "./StartPanel";

const IMAGE_TYPES = ["image/png", "image/webp", "image/jpeg"];
const FOOT_M = 0.3048;

/** Step 1 (doc 06): one screenshot per floor, from the file picker, a drop, or the blueprint folder. */
export function FloorsStep({
  store,
  sources,
}: {
  readonly store: EditorStore;
  readonly sources: EditorSources;
}): JSX.Element {
  const floors = store.draft.value?.floors ?? [];
  const addList = (list: FileList | null): void => {
    const files = Array.from(list ?? []).filter((f) => IMAGE_TYPES.includes(f.type));
    if (files.length > 0) store.addFiles(files);
  };
  return (
    <div class="editor-floors">
      <Section
        title="Screenshots"
        description="One screenshot per floor, lowest floor first. Drop files here, pick them, or list your blueprint folder."
      >
        <div
          class="editor-drop"
          onDragOver={(e) => {
            e.preventDefault();
          }}
          onDrop={(e) => {
            e.preventDefault();
            addList(e.dataTransfer?.files ?? null);
          }}
        >
          <label class="ui-button ui-button--secondary">
            Choose screenshots…
            <input
              type="file"
              multiple
              accept={IMAGE_TYPES.join(",")}
              class="visually-hidden"
              onChange={(e) => {
                addList(e.currentTarget.files);
                e.currentTarget.value = "";
              }}
            />
          </label>
          <span class="muted">or drop PNG, WebP or JPEG files here</span>
        </div>
        <BlueprintList store={store} sources={sources} />
      </Section>
      <Section title="Floors">
        {floors.length === 0 ? (
          <p class="muted">No floors yet.</p>
        ) : (
          <ol class="editor-floor-list">
            {floors.map((f, i) => (
              <FloorRow
                key={f.id}
                store={store}
                floor={f}
                first={i === 0}
                last={i === floors.length - 1}
              />
            ))}
          </ol>
        )}
      </Section>
      <StepNav
        store={store}
        next="extract"
        nextLabel="Next: extract"
        disabled={floors.length === 0}
      />
    </div>
  );
}

function BlueprintList({
  store,
  sources,
}: {
  readonly store: EditorStore;
  readonly sources: EditorSources;
}): JSX.Element | null {
  const [files, setFiles] = useState<File[] | undefined>();
  const folder = sources.blueprints;
  if (!folder.supported) return null;
  return (
    <div class="editor-blueprints">
      <Button
        small
        onClick={() => {
          void folder.listImages().then(setFiles, () => {
            setFiles([]);
          });
        }}
      >
        List blueprint folder
      </Button>
      {files?.length === 0 ? (
        <p class="muted">No screenshots found. Choose a folder in Settings → Files.</p>
      ) : null}
      {files && files.length > 0 ? (
        <ul class="editor-start__list">
          {files.map((f) => (
            <li key={f.name}>
              <Button
                small
                onClick={() => {
                  store.addFiles([f]);
                }}
              >
                Add
              </Button>{" "}
              {f.name}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function FloorRow({
  store,
  floor,
  first,
  last,
}: {
  readonly store: EditorStore;
  readonly floor: EditorFloor;
  readonly first: boolean;
  readonly last: boolean;
}): JSX.Element {
  const patch = (p: Partial<Pick<EditorFloor, "name" | "floorToFloorM">>): void => {
    store.run({ type: "floor", floorId: floor.id, patch: p }, "Edit floor");
  };
  return (
    <li class="editor-floor">
      <input
        class="ui-input"
        aria-label="Floor name"
        value={floor.name}
        maxLength={80}
        onChange={(e) => {
          const name = e.currentTarget.value.trim();
          if (name) patch({ name });
        }}
      />
      <span class="muted">Level {floor.level}</span>
      <label class="muted">
        Floor to floor (ft){" "}
        <input
          class="ui-input editor-floor__num"
          type="number"
          min={7}
          max={40}
          step={0.5}
          value={Math.round((floor.floorToFloorM / FOOT_M) * 10) / 10}
          onChange={(e) => {
            const ft = Number(e.currentTarget.value);
            if (ft >= 7 && ft <= 40) patch({ floorToFloorM: ft * FOOT_M });
          }}
        />
      </label>
      <span class="muted editor-floor__file">
        {floor.source.fileName ?? ""}
        {floor.extracted ? " · extracted" : store.hasImage(floor.id) ? "" : " · no image"}
      </span>
      <Button
        small
        variant="ghost"
        disabled={first}
        onClick={() => {
          store.moveFloor(floor.id, -1);
        }}
        aria-label="Move earlier"
      >
        ↑
      </Button>
      <Button
        small
        variant="ghost"
        disabled={last}
        onClick={() => {
          store.moveFloor(floor.id, 1);
        }}
        aria-label="Move later"
      >
        ↓
      </Button>
      <Button
        small
        variant="danger"
        onClick={() => {
          store.removeFloor(floor.id);
        }}
      >
        Remove
      </Button>
    </li>
  );
}
