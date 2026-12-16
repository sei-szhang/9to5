import { useEffect } from "preact/hooks";
import type { JSX } from "preact";
import { Button, Tabs, type TabSpec } from "../../ui";
import { STEPS, type EditorStore, type Step } from "../store";
import { ExtractStep } from "./ExtractStep";
import { FloorsStep } from "./FloorsStep";
import { LinkStep } from "./LinkStep";
import { RoomsStep } from "./RoomsStep";
import { SaveStep } from "./SaveStep";
import { StartPanel, type EditorSources } from "./StartPanel";
import "./editor.css";

/** Props for {@link EditorScreen}. */
export interface EditorScreenProps {
  readonly store: EditorStore;
  readonly sources: EditorSources;
  /** Link that plays a saved building. */
  readonly playHref: (buildingId: string) => string;
}

const TITLES: Record<Step, string> = {
  floors: "1 Floors",
  extract: "2 Extract and scale",
  rooms: "3 Rooms",
  link: "4 Link floors",
  save: "5 Save and play",
};

/** The Building Editor (doc 06): start panel, then the wizard steps. */
export function EditorScreen({ store, sources, playHref }: EditorScreenProps): JSX.Element {
  const draft = store.draft.value;
  useUndoKeys(store);
  if (!draft) return <StartPanel store={store} sources={sources} />;
  const current = store.step.value;
  const tabs: TabSpec[] = STEPS.map((id) => ({
    id,
    label: TITLES[id],
    flagged: id === "save" && store.issues.value.length > 0,
    content: id === current ? renderStep(store, sources, playHref) : null,
  }));
  const history = store.history.value;
  return (
    <div class="screen editor">
      <div class="editor__bar">
        <strong class="editor__name">{draft.name}</strong>
        <span class="muted">
          {draft.floors.length} floors · {store.issues.value.length} problems
        </span>
        <span class="editor__spacer" />
        <Button
          small
          disabled={!history.undo}
          title={history.undo}
          onClick={() => {
            store.undo();
          }}
        >
          Undo
        </Button>
        <Button
          small
          disabled={!history.redo}
          title={history.redo}
          onClick={() => {
            store.redo();
          }}
        >
          Redo
        </Button>
        <Button
          small
          variant="ghost"
          onClick={() => {
            store.draft.value = undefined;
          }}
        >
          Close
        </Button>
      </div>
      <Tabs
        label="Editor steps"
        tabs={tabs}
        selected={current}
        onSelect={(s) => {
          store.step.value = s as Step;
        }}
      />
    </div>
  );
}

function renderStep(
  store: EditorStore,
  sources: EditorSources,
  playHref: (id: string) => string,
): JSX.Element {
  switch (store.step.value) {
    case "floors":
      return <FloorsStep store={store} sources={sources} />;
    case "extract":
      return <ExtractStep store={store} />;
    case "rooms":
      return <RoomsStep store={store} />;
    case "link":
      return <LinkStep store={store} />;
    case "save":
      return <SaveStep store={store} playHref={playHref} />;
  }
}

function useUndoKeys(store: EditorStore): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (!(e.ctrlKey || e.metaKey) || e.target instanceof HTMLInputElement) return;
      const key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) store.undo();
      else if (key === "y" || (key === "z" && e.shiftKey)) store.redo();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [store]);
}
