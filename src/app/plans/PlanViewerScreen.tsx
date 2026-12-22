import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import type { AppServices } from "../composition-root";
import { hrefFor } from "../router";
import type { ScenarioSummary } from "../scenarios/analyze";
import { canPickScnr, importFromFile, pickAndImport, type ImportResult } from "../scenarios/import";
import { createScenario, deleteScenario } from "../scenarios/store";
import { DEFAULT_FILTER, EMPTY_TEXT, filterRows, type SourceFilter } from "../scenarios/badges";
import { SourceFilterButtons } from "../scenarios/SourceFilterButtons";
import { ScenarioTable } from "../scenarios/ScenarioTable";
import { ScenarioToolbar, useStorageNews } from "../scenarios/ScenarioToolbar";
import { ScenarioViewer } from "../scenarios/ScenarioViewer";
import { useScenarios } from "../scenarios/useScenarios";
import "./plans.css";

/**
 * Scenario Inspector: the table of scenarios, with Create and Import, and with an id
 * (`#/plans/<id>`) the Scenario Editor of one scenario (human feedback; SCR-042, SCR-045).
 */
export function PlanViewerScreen(props: {
  readonly services: AppServices;
  readonly buildingId?: string | undefined;
}): JSX.Element {
  const { services, buildingId } = props;
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState("");
  const [filter, setFilter] = useState<SourceFilter>(DEFAULT_FILTER);
  const rows = useScenarios(services.storage, version);
  const shown = filterRows(rows, filter);
  const bump = (): void => {
    setVersion((v) => v + 1);
  };
  useStorageNews(setNote, bump);
  const row = rows.find((r) => r.id === buildingId);
  if (buildingId !== undefined) {
    return (
      <div class="screen fp-screen">
        {row ? (
          <ScenarioViewer key={row.id} services={services} row={row} onSaved={bump} />
        ) : (
          <p class="muted">
            There is no scenario called {buildingId}.{" "}
            <a href={hrefFor("plans")}>Back to the list</a>
          </p>
        )}
      </div>
    );
  }
  return (
    <div class="screen fp-screen">
      <p class="screen__lead">
        A <strong>scenario</strong> is a folder with a <code>&lt;name&gt;.scnr</code> file that
        lists everything in it. It has three sections of elements: the Blueprint (the building), the
        Library in <code>lib/</code> (furnishings, people, dialogue, tasks, schedules, quizzes) and
        the Manifest in <code>cfg/</code>, which says how each variant uses the Library. Create one
        from scratch, or import a <code>.scnr</code> (a built-in one's works too) to copy it into
        your own scenarios, in <code>content/user/&lt;name&gt;/</code>. Inspect opens one to view or
        edit.
      </p>
      <NewScenario services={services} onNote={setNote} onChanged={bump} />
      {note ? (
        <p class="muted" aria-live="polite">
          {note}
        </p>
      ) : null}
      <SourceFilterButtons filter={filter} onChange={setFilter} />
      {shown.length === 0 && rows.length > 0 ? (
        <p class="muted">{EMPTY_TEXT[filter]}</p>
      ) : (
        <ScenarioTable
          rows={shown}
          actions={(r) => (
            <RowActions row={r} services={services} onNote={setNote} onChanged={bump} />
          )}
        />
      )}
    </div>
  );
}

/** Refresh, Create scenario (from scratch) and Import scenario (a .scnr, copied into your own). */
function NewScenario(props: {
  readonly services: AppServices;
  readonly onNote: (text: string) => void;
  readonly onChanged: () => void;
}): JSX.Element {
  const { services } = props;
  const [naming, setNaming] = useState<string | undefined>();
  const picker = useRef<HTMLInputElement>(null);
  const open = (id: string): void => {
    props.onChanged();
    location.hash = hrefFor("plans", id);
  };
  const finish = (r: ImportResult): void => {
    if (r.message) props.onNote(r.message);
    if (r.id !== undefined) open(r.id);
  };
  return (
    <>
      <ScenarioToolbar onNote={props.onNote} onChanged={props.onChanged}>
        <button
          type="button"
          class="ui-button ui-button--primary"
          onClick={() => {
            setNaming(naming === undefined ? "" : undefined);
          }}
        >
          Create scenario
        </button>
        <button
          type="button"
          class="ui-button"
          title={
            canPickScnr()
              ? "Pick a scenario's .scnr file to copy the scenario into your own"
              : "Pick a .zip of a scenario folder (this browser cannot read the files next to a .scnr)"
          }
          onClick={() => {
            if (canPickScnr()) void pickAndImport(services.storage).then(finish);
            else picker.current?.click();
          }}
        >
          Import scenario
        </button>
        <input
          ref={picker}
          type="file"
          hidden
          accept=".scnr,.zip"
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (file) void importFromFile(services.storage, file).then(finish);
          }}
        />
      </ScenarioToolbar>
      {naming === undefined ? null : (
        <NameForm
          value={naming}
          onInput={setNaming}
          onSubmit={(title) => {
            setNaming(undefined);
            void createScenario(services.storage, title).then(open);
          }}
        />
      )}
    </>
  );
}

/** Inspect, and Delete (asks twice) for your own scenarios. */
function RowActions(props: {
  readonly row: ScenarioSummary;
  readonly services: AppServices;
  readonly onNote: (text: string) => void;
  readonly onChanged: () => void;
}): JSX.Element {
  const { row } = props;
  const [confirming, setConfirming] = useState(false);
  return (
    <span class="scn-actions">
      <a class="ui-button ui-button--primary" href={hrefFor("plans", row.id)}>
        Inspect
      </a>
      {row.source === "user" || row.source === "saved" ? (
        <button
          type="button"
          class="ui-button"
          aria-label={`Delete ${row.name}`}
          onClick={() => {
            if (!confirming) {
              setConfirming(true);
              return;
            }
            setConfirming(false);
            void deleteScenario(props.services.storage, row).then((message) => {
              if (message) props.onNote(message);
              props.onChanged();
            });
          }}
        >
          {confirming ? "Click again to delete" : "Delete"}
        </button>
      ) : null}
    </span>
  );
}

function NameForm(props: {
  readonly value: string;
  readonly onInput: (v: string) => void;
  readonly onSubmit: (title: string) => void;
}): JSX.Element {
  return (
    <form
      class="scn-actions"
      onSubmit={(e) => {
        e.preventDefault();
        if (props.value.trim()) props.onSubmit(props.value.trim());
      }}
    >
      <input
        type="text"
        class="ui-input"
        placeholder="Scenario name"
        aria-label="Scenario name"
        value={props.value}
        autofocus
        onInput={(e) => {
          props.onInput(e.currentTarget.value);
        }}
      />
      <button type="submit" class="ui-button ui-button--primary" disabled={!props.value.trim()}>
        Create
      </button>
    </form>
  );
}
