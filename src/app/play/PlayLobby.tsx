import type { JSX } from "preact";
import { useState } from "preact/hooks";
import type { StoragePort } from "../../core";
import { hrefFor, playHref } from "../router";
import {
  isEditable,
  ScenarioTable,
  ScenarioToolbar,
  useScenarios,
  type ScenarioSummary,
} from "../scenarios";

/**
 * Play lobby: a table of the scenarios under `content/preset/` and `content/user/` and the floor
 * plans saved in this browser. Presets are read-only (FR-APP-02, SCR-014, SCR-036, SCR-042).
 */
export function PlayLobby({ storage }: { readonly storage: StoragePort }): JSX.Element {
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState("");
  const rows = useScenarios(storage, version);
  const bump = (): void => {
    setVersion((v) => v + 1);
  };
  const actions = (row: ScenarioSummary): JSX.Element => <RowActions row={row} />;
  return (
    <div class="screen play-lobby">
      <p class="screen__lead">
        Pick a scenario to play. A ✓ marks the parts it has; a – marks what is missing, and a
        scenario with only a floor plan is still playable. Timed Play runs the 9-to-5 clock and
        starts a new day at 5 PM. Presets are read-only. Your own scenarios go in{" "}
        <code>content/user/&lt;name&gt;/</code>, one folder each.
      </p>
      <ScenarioToolbar onNote={setNote} onChanged={bump}>
        <a class="ui-button" href={hrefFor("plans")}>
          Open the Scenario Inspector
        </a>
      </ScenarioToolbar>
      {note ? (
        <p class="muted" aria-live="polite">
          {note}
        </p>
      ) : null}
      <ScenarioTable rows={rows} actions={actions} />
    </div>
  );
}

/** Play buttons only: deleting and editing belong to the Scenario Inspector (human feedback 9). */
function RowActions({ row }: { readonly row: ScenarioSummary }): JSX.Element {
  return (
    <span class="scn-actions">
      <a class="ui-button ui-button--primary" href={playHref(row.id, "timed")}>
        Timed Play
      </a>
      <a class="ui-button" href={playHref(row.id, "free")}>
        Free Play
      </a>
      {isEditable(row) ? (
        <a class="ui-button" href={hrefFor("plans", row.id)} aria-label={`Edit ${row.name}`}>
          Edit
        </a>
      ) : null}
    </span>
  );
}
