import type { JSX } from "preact";
import { useState } from "preact/hooks";
import type { AppServices } from "../composition-root";
import { hrefFor } from "../router";
import type { ScenarioSummary } from "../scenarios/analyze";
import { copyScenario, createScenario, deleteScenario, savedNote } from "../scenarios/store";
import { EMPTY_TEXT, filterRows, scenarioFilter } from "../scenarios/badges";
import { moveToFolder } from "../scenarios/move";
import { userFolderState } from "../scenarios/user-folder";
import { SourceFilterButtons } from "../scenarios/SourceFilterButtons";
import { ScenarioTable } from "../scenarios/ScenarioTable";
import { ScenarioToolbar, useStorageNews } from "../scenarios/ScenarioToolbar";
import { ScenarioViewer } from "../scenarios/ScenarioViewer";
import { useScenarios } from "../scenarios/useScenarios";
import "./plans.css";

/**
 * Scenario Inspector: the table of scenarios, with Create and Copy, and with an id
 * (`#/plans/<id>`) the Scenario Editor of one scenario (human feedback; SCR-042, SCR-045).
 */
export function PlanViewerScreen(props: {
  readonly services: AppServices;
  readonly buildingId?: string | undefined;
}): JSX.Element {
  const { services, buildingId } = props;
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState("");
  const filter = scenarioFilter.value;
  const rows = useScenarios(services.storage, version);
  const shown = filterRows(rows, filter);
  const bump = (): void => {
    setVersion((v) => v + 1);
  };
  useStorageNews(setNote, bump, services);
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
        from scratch, or press Copy on any scenario to get your own, kept in{" "}
        <code>content/user/&lt;name&gt;/</code> or in this browser. Inspect opens one to view or
        edit.
      </p>
      <NewScenario services={services} onNote={setNote} onChanged={bump} />
      {note ? (
        <p class="muted" aria-live="polite">
          {note}
        </p>
      ) : null}
      <SourceFilterButtons
        filter={filter}
        onChange={(f) => {
          scenarioFilter.value = f;
          setNote("");
        }}
      />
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

/** Refresh and Create scenario (from scratch). */
function NewScenario(props: {
  readonly services: AppServices;
  readonly onNote: (text: string) => void;
  readonly onChanged: () => void;
}): JSX.Element {
  const { services } = props;
  const [naming, setNaming] = useState<string | undefined>();
  const open = (id: string): void => {
    props.onChanged();
    location.hash = hrefFor("plans", id);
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

/** Inspect, Copy, and for your own scenarios Move to folder and Delete (asks twice). */
function RowActions(props: {
  readonly row: ScenarioSummary;
  readonly services: AppServices;
  readonly onNote: (text: string) => void;
  readonly onChanged: () => void;
}): JSX.Element {
  const { row } = props;
  const [confirming, setConfirming] = useState(false);
  const [copying, setCopying] = useState(false);
  const copy = (): void => {
    setCopying(true);
    void copyScenario(props.services.storage, row)
      .then((made) => {
        scenarioFilter.value = "user";
        props.onNote(`Copied to "${made.title}". ${savedNote(made.where, made.id)}`);
        props.onChanged();
      })
      .catch((error: unknown) => {
        props.onNote(`Not copied: ${error instanceof Error ? error.message : String(error)}`);
      })
      .finally(() => {
        setCopying(false);
      });
  };
  return (
    <span class="scn-actions">
      <a class="ui-button ui-button--primary" href={hrefFor("plans", row.id)}>
        Inspect
      </a>
      <button
        type="button"
        class="ui-button"
        aria-label={`Copy ${row.name}`}
        disabled={copying}
        onClick={copy}
      >
        Copy
      </button>
      <MoveButton {...props} />
      {row.source === "user" ? (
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

/** Move to folder, for a scenario still in the browser once content/user is connected. */
function MoveButton(props: {
  readonly row: ScenarioSummary;
  readonly services: AppServices;
  readonly onNote: (text: string) => void;
  readonly onChanged: () => void;
}): JSX.Element | null {
  const { row } = props;
  const [moving, setMoving] = useState(false);
  if (row.location !== "browser" || userFolderState.value.kind !== "folder") return null;
  const move = (): void => {
    setMoving(true);
    void moveToFolder(props.services.storage, row.id)
      .then((out) => {
        props.onNote(
          out.moved
            ? `Moved ${row.name} to content/${out.id}.`
            : `${row.name} stayed in the browser: ${out.message}`,
        );
        props.onChanged();
      })
      .finally(() => {
        setMoving(false);
      });
  };
  return (
    <button
      type="button"
      class="ui-button"
      aria-label={`Move ${row.name} to the folder`}
      disabled={moving}
      onClick={move}
    >
      Move to folder
    </button>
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
