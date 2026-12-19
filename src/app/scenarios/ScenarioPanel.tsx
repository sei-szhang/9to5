import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { StoragePort } from "../../core";
import { loadSpecText } from "../plans/spec-store";
import { PRESETS } from "../play/building-catalog";
import { ELEMENTS, formatOf, isEditable, type ScenarioSummary } from "./analyze";
import { bundledFolder, presetDocument } from "./bundled";
import { chosenFolder, persistFolders, readFolders } from "./folder";
import { ScenarioTable } from "./ScenarioTable";
import { useScenarios } from "./useScenarios";

/** The pretty-printed JSON of one file of a scenario, or undefined when it is not there. */
async function readFile(
  storage: StoragePort,
  row: ScenarioSummary,
  name: string,
): Promise<string | undefined> {
  if (row.source === "preset") {
    const entry = PRESETS.find((p) => p.id === row.id);
    const doc = entry ? presetDocument(entry.file) : undefined;
    return doc === undefined ? undefined : JSON.stringify(doc, null, 2);
  }
  if (row.source === "saved") return loadSpecText(storage, row.id);
  const doc = (bundledFolder(row.id) ?? chosenFolder(row.id))?.files.get(name);
  return doc === undefined ? undefined : JSON.stringify(doc, null, 2);
}

/**
 * Scenario Editor, scenario tab: pick a scenario, see which elements it has and which are missing,
 * and read each file. Read-only for now; visual editing of the elements is a later step. The
 * floor plan can be opened in the floor spec viewer (human feedback 13).
 */
export function ScenarioPanel(props: {
  readonly storage: StoragePort;
  readonly onOpenFloorSpec: (name: string, text: string) => void;
}): JSX.Element {
  const { storage } = props;
  const [version, setVersion] = useState(0);
  const [selected, setSelected] = useState<string | undefined>();
  const rows = useScenarios(storage, version);
  const row = rows.find((r) => r.id === selected);
  return (
    <section class="scn-panel">
      <p class="muted">
        A scenario is a floor plan plus the furnishings, people, tasks, schedule and rules around
        it. Pick one to see what it has and what is missing. Contents are read-only here.
      </p>
      <p class="scn-actions">
        <label class="ui-button">
          Load a scenario folder…
          <input
            type="file"
            hidden
            // @ts-expect-error webkitdirectory is a non-standard attribute that Preact passes through
            webkitdirectory=""
            onChange={(e) => {
              const input = e.currentTarget;
              const files = Array.from(input.files ?? []);
              input.value = "";
              void readFolders(files).then(async (found) => {
                await persistFolders(storage, found).catch(() => undefined);
                setVersion((v) => v + 1);
                if (found[0]) setSelected(found[0].id);
              });
            }}
          />
        </label>
      </p>
      <ScenarioTable
        rows={rows}
        selectedId={selected}
        actions={(r) => (
          <button
            type="button"
            class="ui-button"
            aria-pressed={r.id === selected}
            onClick={() => {
              setSelected(r.id);
            }}
          >
            Inspect
          </button>
        )}
      />
      {row ? (
        <ScenarioDetail
          key={row.id}
          row={row}
          storage={storage}
          onOpenFloorSpec={props.onOpenFloorSpec}
        />
      ) : (
        <p class="muted">Choose a scenario above to inspect it.</p>
      )}
    </section>
  );
}

function ScenarioDetail(props: {
  readonly row: ScenarioSummary;
  readonly storage: StoragePort;
  readonly onOpenFloorSpec: (name: string, text: string) => void;
}): JSX.Element {
  const { row, storage } = props;
  const [texts, setTexts] = useState<ReadonlyMap<string, string | undefined>>(new Map());
  useEffect(() => {
    const names = [
      ...new Set(ELEMENTS.flatMap((e) => row.elements[e.id].files.map((f) => f.name))),
    ];
    void Promise.all(names.map(async (n) => [n, await readFile(storage, row, n)] as const)).then(
      (all) => {
        setTexts(new Map(all));
      },
    );
  }, [row.id]);
  const planFile = row.elements.floorplan.files.find((f) => f.present)?.name;
  const planText = planFile === undefined ? undefined : texts.get(planFile);
  const isSpec = planText !== undefined && formatOf(safeParse(planText)) === "9to5-floorplan";
  return (
    <div class="scn-detail">
      <h2 class="scn-detail__title">{row.name}</h2>
      <p class="muted">
        {row.hasSetup
          ? "This scenario has a setup.json that ties its files together."
          : "No setup.json: only the floor plan can be played."}
        {isEditable(row) ? " Saved in this browser." : " Read-only."}
      </p>
      {planFile !== undefined && planText !== undefined && isSpec ? (
        <p>
          <button
            type="button"
            class="ui-button ui-button--primary"
            onClick={() => {
              props.onOpenFloorSpec(planFile, planText);
            }}
          >
            Open the floor spec in the viewer
          </button>
        </p>
      ) : null}
      <ul class="scn-detail__list">
        {ELEMENTS.map((e) => {
          const el = row.elements[e.id];
          return (
            <li key={e.id}>
              <strong>{e.label}</strong>: {el.present ? "present" : "missing"}
              {el.files.length === 0 ? (
                <span class="scn-detail__missing"> (no file)</span>
              ) : (
                el.files.map((f) => (
                  <details key={f.name} class="scn-detail__file" open={false}>
                    <summary class={f.present ? "" : "scn-detail__missing"}>
                      {f.name}
                      {f.present ? "" : " (missing)"}
                    </summary>
                    {f.present ? (
                      <pre class="scn-detail__json">{texts.get(f.name) ?? "Loading…"}</pre>
                    ) : null}
                  </details>
                ))
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
