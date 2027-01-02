import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { loadBuiltinProps } from "../../game";
import { loadFolder } from "../worlds/bundled";
import { HoldButton } from "../../ui";
import type { AppServices } from "../composition-root";
import { hrefFor } from "../router";
import type { WorldSummary } from "../worlds/analyze";
import { copyWorld, createWorld, deleteWorld, savedNote } from "../worlds/store";
import { EMPTY_TEXT, filterRows, worldFilter } from "../worlds/badges";
import { moveToFolder } from "../worlds/move";
import { userFolderState } from "../worlds/user-folder";
import { SourceFilterButtons } from "../worlds/SourceFilterButtons";
import { WorldHelpButton } from "../worlds/MapHelp";
import { WorldTable } from "../worlds/WorldTable";
import { useStorageNews } from "../worlds/WorldToolbar";
import { WorldViewer } from "../worlds/WorldViewer";
import { useWorlds } from "../worlds/useWorlds";
import "./plans.css";

/**
 * World Inspector: the table of worlds, with Create and Copy, and with an id
 * (`#/plans/<id>`) the World Editor of one world (human feedback; SCR-042, SCR-045).
 */
export function PlanViewerScreen(props: {
  readonly services: AppServices;
  readonly buildingId?: string | undefined;
}): JSX.Element {
  const { services, buildingId } = props;
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState("");
  const filter = worldFilter.value;
  const rows = useWorlds(services.storage, version);
  const shown = filterRows(rows, filter);
  const bump = (): void => {
    setVersion((v) => v + 1);
  };
  useStorageNews(setNote, bump, services);
  const row = rows.find((r) => r.id === buildingId);
  const download = useDownload(buildingId);
  if (buildingId !== undefined) {
    return (
      <div class="screen fp-screen">
        {row && download !== "ready" ? (
          <p class="muted" aria-live="polite">
            {download}
          </p>
        ) : row ? (
          <WorldViewer key={row.id} services={services} row={row} onSaved={bump} />
        ) : (
          <p class="muted">
            There is no world called {buildingId}. <a href={hrefFor("plans")}>Back to the list</a>
          </p>
        )}
      </div>
    );
  }
  return (
    <div class="screen fp-screen world-list">
      <NewWorld services={services} onChanged={bump} />
      {note ? (
        <p class="muted" aria-live="polite">
          {note}
        </p>
      ) : null}
      <div class="play-lobby__filters">
        <SourceFilterButtons
          filter={filter}
          onChange={(f) => {
            worldFilter.value = f;
            setNote("");
          }}
        />
      </div>
      {shown.length === 0 && rows.length > 0 ? (
        <p class="muted">{EMPTY_TEXT[filter]}</p>
      ) : (
        <WorldTable
          rows={shown}
          actions={(r) => (
            <RowActions row={r} services={services} onNote={setNote} onChanged={bump} />
          )}
        />
      )}
    </div>
  );
}

/**
 * Downloads the world the editor opens, and every built-in model (one may be named while editing):
 * "ready", or what to show meanwhile. Only the hosted version has anything to wait for (SCR-2550).
 */
function useDownload(id: string | undefined): string {
  const [done, setDone] = useState<{ readonly id: string; readonly text: string }>();
  useEffect(() => {
    if (id === undefined) return;
    void Promise.all([loadFolder(id), loadBuiltinProps()]).then(
      () => {
        setDone({ id, text: "ready" });
      },
      (error: unknown) => {
        setDone({ id, text: error instanceof Error ? error.message : String(error) });
      },
    );
  }, [id]);
  return done && done.id === id ? done.text : "Loading…";
}

/** Create world (from scratch), and the way to Play. */
function NewWorld(props: {
  readonly services: AppServices;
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
      <p class="scn-actions">
        <button
          type="button"
          class="ui-button ui-button--primary"
          onClick={() => {
            setNaming(naming === undefined ? "" : undefined);
          }}
        >
          Create world
        </button>
        <a class="ui-button" href={hrefFor("play")}>
          Switch to Play
        </a>
        <WorldHelpButton modals={services.modals} />
      </p>
      {naming === undefined ? null : (
        <NameForm
          value={naming}
          onInput={setNaming}
          onSubmit={(title) => {
            setNaming(undefined);
            void createWorld(services.storage, title).then(open);
          }}
        />
      )}
    </>
  );
}

/** Inspect (built-in) or Edit (yours), Copy, and for your own worlds Move to folder and Delete (held). */
function RowActions(props: {
  readonly row: WorldSummary;
  readonly services: AppServices;
  readonly onNote: (text: string) => void;
  readonly onChanged: () => void;
}): JSX.Element {
  const { row } = props;
  const [copying, setCopying] = useState(false);
  const copy = (): void => {
    setCopying(true);
    void copyWorld(props.services.storage, row)
      .then((made) => {
        worldFilter.value = "user";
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
        {row.source === "user" ? "Edit" : "Inspect"}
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
        <HoldButton
          aria-label={`Delete ${row.name}`}
          onHold={() => {
            void deleteWorld(props.services.storage, row).then((message) => {
              if (message) props.onNote(message);
              props.onChanged();
            });
          }}
        >
          Delete
        </HoldButton>
      ) : null}
    </span>
  );
}

/** Move to folder, for a world still in the browser once content/user is connected. */
function MoveButton(props: {
  readonly row: WorldSummary;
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
        placeholder="World name"
        aria-label="World name"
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
