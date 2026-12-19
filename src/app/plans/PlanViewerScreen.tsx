import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import type { AppServices } from "../composition-root";
import { hrefFor } from "../router";
import type { ScenarioSummary } from "../scenarios/analyze";
import { createScenario, deleteScenario, importScenario, readImport } from "../scenarios/store";
import { ScenarioTable } from "../scenarios/ScenarioTable";
import { ScenarioToolbar } from "../scenarios/ScenarioToolbar";
import { ScenarioViewer } from "../scenarios/ScenarioViewer";
import { useScenarios } from "../scenarios/useScenarios";
import "./plans.css";

/**
 * Scenario Editor: the table of scenarios, with Create and Import, and with an id
 * (`#/plans/<id>`) the Scenario Viewer of one scenario (human feedback; SCR-042, SCR-045).
 */
export function PlanViewerScreen(props: {
  readonly services: AppServices;
  readonly buildingId?: string | undefined;
}): JSX.Element {
  const { services, buildingId } = props;
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState("");
  const rows = useScenarios(services.storage, version);
  const bump = (): void => {
    setVersion((v) => v + 1);
  };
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
        A <strong>scenario</strong> is a folder: a floor plan spec, a setup that says how the banks
        (furnishings, people, dialogue, tasks, schedules, quizzes) are used, and a{" "}
        <code>scenario.json</code> that says who made it. Create one from scratch, or import a
        folder (a preset's folder works too) to copy it into your own scenarios, in{" "}
        <code>content/user/&lt;name&gt;/</code>. Inspect opens one to view or edit.
      </p>
      <NewScenario services={services} onNote={setNote} onChanged={bump} />
      {note ? (
        <p class="muted" aria-live="polite">
          {note}
        </p>
      ) : null}
      <ScenarioTable
        rows={rows}
        actions={(r) => (
          <RowActions row={r} services={services} onNote={setNote} onChanged={bump} />
        )}
      />
    </div>
  );
}

/** Refresh, Create scenario (from scratch) and Import scenario folder (copied into your own). */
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
  const onPicked = (files: File[]): void => {
    void readImport(files).then(async (imported) => {
      if (!imported) {
        props.onNote("That folder holds no scenario JSON files, so nothing was imported.");
        return;
      }
      open(await importScenario(services.storage, imported));
    });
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
          title="Pick a scenario folder (scenario.json, setup.json, the banks...) to copy into your scenarios"
          onClick={() => picker.current?.click()}
        >
          Import scenario folder
        </button>
        <input
          ref={picker}
          type="file"
          hidden
          // @ts-expect-error webkitdirectory is not in the DOM typings
          webkitdirectory=""
          multiple
          onChange={(e) => {
            const files = [...(e.currentTarget.files ?? [])];
            e.currentTarget.value = "";
            onPicked(files);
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
