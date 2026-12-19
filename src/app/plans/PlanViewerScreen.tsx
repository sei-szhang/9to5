import type { JSX } from "preact";
import { useState } from "preact/hooks";
import type { AppServices } from "../composition-root";
import { hrefFor } from "../router";
import { removeScenario } from "../scenarios/remove";
import { ScenarioTable } from "../scenarios/ScenarioTable";
import { ScenarioToolbar } from "../scenarios/ScenarioToolbar";
import { ScenarioViewer } from "../scenarios/ScenarioViewer";
import { useScenarios } from "../scenarios/useScenarios";
import "./plans.css";

/**
 * Scenario Editor: the table of scenarios, and with an id (`#/plans/<id>`) the Scenario Viewer of
 * one scenario (human feedback 6, 7, 9; SCR-042).
 */
export function PlanViewerScreen(props: {
  readonly services: AppServices;
  readonly buildingId?: string | undefined;
}): JSX.Element {
  const { services, buildingId } = props;
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState<string | undefined>();
  const rows = useScenarios(services.storage, version);
  const row = rows.find((r) => r.id === buildingId);
  if (buildingId !== undefined) {
    return (
      <div class="screen fp-screen">
        {row ? (
          <ScenarioViewer key={row.id} services={services} row={row} />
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
        A <strong>scenario</strong> is a folder: a floor plan spec plus the furnishings, people,
        tasks and rules around it, and a <code>scenario.json</code> that says who made it. Inspect
        one to see every part of it in the Scenario Viewer. Your own scenarios live in{" "}
        <code>content/user/&lt;name&gt;/</code>.
      </p>
      <ScenarioToolbar
        onNote={setNote}
        onChanged={() => {
          setVersion((v) => v + 1);
        }}
      />
      {note ? (
        <p class="muted" aria-live="polite">
          {note}
        </p>
      ) : null}
      <ScenarioTable
        rows={rows}
        actions={(r) => (
          <span class="scn-actions">
            <a class="ui-button ui-button--primary" href={hrefFor("plans", r.id)}>
              Inspect
            </a>
            {r.source === "user" || r.source === "saved" ? (
              <button
                type="button"
                class="ui-button"
                aria-label={`Delete ${r.name}`}
                onClick={() => {
                  if (confirming !== r.id) {
                    setConfirming(r.id);
                    return;
                  }
                  setConfirming(undefined);
                  void removeScenario(services.storage, r).then((message) => {
                    if (message) setNote(message);
                    setVersion((v) => v + 1);
                  });
                }}
              >
                {confirming === r.id ? "Click again to delete" : "Delete"}
              </button>
            ) : null}
          </span>
        )}
      />
    </div>
  );
}
