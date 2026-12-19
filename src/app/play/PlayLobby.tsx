import type { JSX } from "preact";
import { useState } from "preact/hooks";
import type { StoragePort } from "../../core";
import { hrefFor, playHref } from "../router";
import {
  isEditable,
  forgetFolder,
  persistFolders,
  readFolders,
  ScenarioTable,
  useScenarios,
  type ScenarioSummary,
} from "../scenarios";

/**
 * Play lobby: a table of the scenarios under `content/` (demos, presets, your own), any folder the
 * player chooses, and buildings saved in the browser. Presets and demos cannot be edited or
 * deleted (FR-APP-02, SCR-014, SCR-036).
 */
export function PlayLobby({ storage }: { readonly storage: StoragePort }): JSX.Element {
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState<string | undefined>();
  const rows = useScenarios(storage, version);
  const remove = (id: string): void => {
    void storage.deleteBuilding(id).then(() => {
      setVersion((v) => v + 1);
    });
  };
  const chooseFolder = (files: FileList | null): void => {
    if (!files || files.length === 0) return;
    void readFolders(Array.from(files)).then(async (found) => {
      await persistFolders(storage, found).catch(() => undefined);
      setNote(
        found.length === 0
          ? "That folder has no JSON files."
          : `Added ${String(found.length)} scenario${found.length === 1 ? "" : "s"} from the folder (remembered in this browser).`,
      );
      setVersion((v) => v + 1);
    });
  };
  const actions = (row: ScenarioSummary): JSX.Element => (
    <RowActions
      row={row}
      confirming={confirming === row.id}
      onForget={() => {
        void forgetFolder(storage, row.id).then(() => {
          setVersion((v) => v + 1);
        });
      }}
      onDelete={() => {
        if (confirming === row.id) {
          setConfirming(undefined);
          remove(row.id);
        } else setConfirming(row.id);
      }}
    />
  );
  return (
    <div class="screen play-lobby">
      <p class="screen__lead">
        Pick a scenario to play. A ✓ marks the parts it has; a – marks what is missing, and a
        scenario with only a floor plan is still playable. Timed runs the 9-to-5 clock and starts a
        new day at 5 PM; Free Play has no clock. Presets and demos are read-only. Your own scenarios
        go in <code>content/user/</code>.
      </p>
      <p class="scn-actions">
        <label class="ui-button">
          Choose another folder…
          <input
            type="file"
            hidden
            // @ts-expect-error webkitdirectory is a non-standard attribute that Preact passes through
            webkitdirectory=""
            onChange={(e) => {
              const input = e.currentTarget;
              chooseFolder(input.files);
              input.value = "";
            }}
          />
        </label>
        <a class="ui-button" href={hrefFor("plans")}>
          Open the Scenario Editor
        </a>
      </p>
      {note ? <p class="muted">{note}</p> : null}
      <ScenarioTable rows={rows} actions={actions} />
    </div>
  );
}

function RowActions(props: {
  readonly row: ScenarioSummary;
  readonly confirming: boolean;
  readonly onDelete: () => void;
  readonly onForget: () => void;
}): JSX.Element {
  const { row } = props;
  return (
    <span class="scn-actions">
      {row.hasSetup ? (
        <a class="ui-button ui-button--primary" href={playHref(row.id, "timed")}>
          Play the week
        </a>
      ) : (
        <>
          <a class="ui-button ui-button--primary" href={playHref(row.id, "timed")}>
            Timed (9to5)
          </a>
          <a class="ui-button" href={playHref(row.id, "free")}>
            Free Play
          </a>
        </>
      )}
      {row.source === "folder" ? (
        <button type="button" class="ui-button" onClick={props.onForget}>
          Forget
        </button>
      ) : null}
      {isEditable(row) ? (
        <>
          <a class="ui-button" href={hrefFor("plans", row.id)} aria-label={`Edit ${row.name}`}>
            Edit
          </a>
          <button
            type="button"
            class="ui-button"
            aria-label={`Delete ${row.name}`}
            onClick={props.onDelete}
          >
            {props.confirming ? "Click again to delete" : "Delete"}
          </button>
        </>
      ) : null}
    </span>
  );
}
