import { useState } from "preact/hooks";
import type { JSX } from "preact";
import { Button, Section, StatusPill } from "../../ui";
import type { ReadinessItem } from "../model/link";
import type { EditorStore } from "../store";

const READINESS_TEXT: Record<ReadinessItem["check"], string> = {
  water: "Water",
  restroom: "Restroom",
  kitchen: "Kitchen or food",
  conference: "A conference room",
  "start-desks": "3 or more start desks",
  exit: "An exit door",
};
const MAX_ISSUES = 30;

/** Step 5 (doc 06 step 7): validate, save, then play or export. */
export function SaveStep({
  store,
  playHref,
}: {
  readonly store: EditorStore;
  readonly playHref: (id: string) => string;
}): JSX.Element {
  const draft = store.draft.value;
  const [busy, setBusy] = useState(false);
  if (!draft) return <p class="muted">Nothing to save.</p>;
  const issues = store.issues.value;
  const names = new Map(draft.floors.map((f) => [f.id, f.name]));
  const saved = store.savedId.value;
  const save = (): void => {
    setBusy(true);
    void store.save().finally(() => {
      setBusy(false);
    });
  };
  return (
    <div class="editor-save">
      <Section title="Problems" description="Problems block saving. Fix them in the earlier steps.">
        {issues.length === 0 ? (
          <StatusPill tone="ok">No problems</StatusPill>
        ) : (
          <ul class="editor-issues">
            {issues.slice(0, MAX_ISSUES).map((i, k) => (
              <li key={k}>
                {i.floorId ? <strong>{names.get(i.floorId)}: </strong> : null}
                {i.message}
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section
        title="Gameplay readiness"
        description="Warnings only; the building can be saved and played without them."
      >
        <ul class="editor-issues">
          {store.ready.value.map((r) => (
            <li key={`${r.check}-${r.floorId ?? ""}`}>
              <StatusPill tone={r.ok ? "ok" : "warn"}>{r.ok ? "Yes" : "Missing"}</StatusPill>{" "}
              {READINESS_TEXT[r.check]}
              {r.floorId ? ` on ${names.get(r.floorId) ?? r.floorId}` : ""}
            </li>
          ))}
        </ul>
      </Section>
      <div class="editor__row">
        <Button variant="primary" busy={busy} disabled={issues.length > 0} onClick={save}>
          Save building
        </Button>
        {saved ? (
          <a class="ui-button ui-button--primary" href={playHref(saved)}>
            Play it
          </a>
        ) : null}
        <Button
          onClick={() => {
            exportJson(store);
          }}
        >
          Export .9to5.json
        </Button>
        <Button
          onClick={() => {
            download(store.sanitizedFile());
          }}
        >
          Export sanitized geometry
        </Button>
      </div>
    </div>
  );
}

function exportJson(store: EditorStore): void {
  download(store.exportFile());
}

/** Saves a JSON file through a temporary link. */
function download(file: { readonly name: string; readonly text: string } | undefined): void {
  if (!file) return;
  const url = URL.createObjectURL(new Blob([file.text], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
