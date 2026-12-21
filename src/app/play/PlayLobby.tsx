import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { StoragePort } from "../../core";
import type { ModalStore } from "../../ui";
import { hrefFor, playHref } from "../router";
import {
  emptyProgress,
  isEditable,
  loadProgress,
  randomVariant,
  resetScores,
  type BestScore,
  type ScenarioProgress,
  saveProgress,
  ScenarioTable,
  ScenarioToolbar,
  useScenarios,
  type ScenarioSummary,
} from "../scenarios";

/**
 * Play lobby: a table of the scenarios under `content/preset/` and `content/user/` and the floor
 * plans saved in this browser. Presets are read-only (FR-APP-02, SCR-014, SCR-036, SCR-042).
 */
export function PlayLobby({
  storage,
  modals,
}: {
  readonly storage: StoragePort;
  readonly modals: ModalStore;
}): JSX.Element {
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState("");
  const rows = useScenarios(storage, version);
  const bump = (): void => {
    setVersion((v) => v + 1);
  };
  const actions = (row: ScenarioSummary): JSX.Element => (
    <RowActions row={row} storage={storage} modals={modals} />
  );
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

/** The date part of an ISO time, as written. */
const dayOf = (iso: string): string => iso.slice(0, 10);

/**
 * Play buttons, the variant choice with its best PP, the scenario's EP bank and the scenario
 * settings (round-3 15 and 23). Deleting and editing belong to the Scenario Editor.
 */
function RowActions(props: {
  readonly row: ScenarioSummary;
  readonly storage: StoragePort;
  readonly modals: ModalStore;
}): JSX.Element {
  const { row, storage, modals } = props;
  const variants = row.variants;
  const [choice, setChoice] = useState<string>(variants[0]?.id ?? "");
  const [progress, setProgress] = useState(emptyProgress());
  useEffect(() => {
    let live = true;
    if (variants.length > 0)
      void loadProgress(storage, row.id).then((p) => {
        if (live) setProgress(p);
      });
    return () => {
      live = false;
    };
  }, [row.id, variants.length]);
  const play = (mode: "timed" | "free") => (e: Event) => {
    if (variants.length === 0) return;
    e.preventDefault();
    const id = choice === RANDOM ? randomVariant(variants.map((v) => v.id)) : choice;
    location.hash = `${playHref(row.id, mode)}&variant=${encodeURIComponent(id ?? "")}`;
  };
  const best = choice === RANDOM ? undefined : progress.best[choice];
  const openSettings = (): void => {
    void modals.open({
      title: `${row.name} settings`,
      dismissResult: false,
      render: (close) => (
        <ScenarioSettings
          variants={variants}
          progress={progress}
          onReset={() => {
            const next = resetScores(progress);
            void saveProgress(storage, row.id, next);
            setProgress(next);
            close(true);
          }}
          onCancel={() => {
            close(false);
          }}
        />
      ),
    });
  };
  return (
    <span class="scn-actions">
      {variants.length > 0 ? (
        <VariantPicker
          row={row}
          choice={choice}
          best={best}
          ep={progress.ep}
          onChoice={setChoice}
          onSettings={openSettings}
        />
      ) : null}
      <a
        class="ui-button ui-button--primary"
        href={playHref(row.id, "timed")}
        onClick={play("timed")}
      >
        Timed Play
      </a>
      <a class="ui-button" href={playHref(row.id, "free")} onClick={play("free")}>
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

const RANDOM = "$random";

/** The scenario settings dialog: what is banked and the reset button. */
function ScenarioSettings(props: {
  readonly variants: ScenarioSummary["variants"];
  readonly progress: ScenarioProgress;
  readonly onReset: () => void;
  readonly onCancel: () => void;
}): JSX.Element {
  const { progress } = props;
  return (
    <div class="scn-settings">
      <p>
        EP in the bank: <strong>{String(progress.ep)}</strong>. Best PP:{" "}
        {props.variants
          .map((v) => `${v.name} ${String(progress.best[v.id]?.pp ?? "–")}`)
          .join(", ")}
        .
      </p>
      <p>Resetting sets the EP bank and every variant's best PP back to zero.</p>
      <button type="button" class="ui-button ui-button--primary" onClick={props.onReset}>
        Reset EP and PP
      </button>{" "}
      <button type="button" class="ui-button" onClick={props.onCancel}>
        Cancel
      </button>
    </div>
  );
}

/** The variant list with "Random variant", its best PP, the EP bank and the settings button. */
function VariantPicker(props: {
  readonly row: ScenarioSummary;
  readonly choice: string;
  readonly best: BestScore | undefined;
  readonly ep: number;
  readonly onChoice: (id: string) => void;
  readonly onSettings: () => void;
}): JSX.Element {
  const { row, best } = props;
  return (
    <span class="scn-variant">
      <select
        aria-label={`Variant of ${row.name}`}
        value={props.choice}
        onChange={(e) => {
          props.onChoice((e.target as HTMLSelectElement).value);
        }}
      >
        {row.variants.map((v) => (
          <option key={v.id} value={v.id}>
            {v.name}
          </option>
        ))}
        <option value={RANDOM}>Random variant</option>
      </select>
      <span class="muted scn-variant__score">
        {best ? `Best ${String(best.pp)} PP (${dayOf(best.at)})` : "No best PP yet"} · EP bank{" "}
        {String(props.ep)}
      </span>
      <button
        type="button"
        class="ui-button"
        aria-label={`Settings of ${row.name}`}
        onClick={props.onSettings}
      >
        ⚙
      </button>
    </span>
  );
}
