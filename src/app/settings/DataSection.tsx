import { useEffect, useState } from "preact/hooks";
import type { JSX } from "preact";
import { defaultSettings } from "../../core";
import { HoldButton, Section } from "../../ui";
import { clearPageData } from "../../platform";
import type { AppServices } from "../composition-root";
import {
  DATA_LABELS,
  describeData,
  disconnectUserFolder,
  resetData,
  resetEverything,
  userFolderState,
  type DataCategory,
  type DataEntry,
} from "../worlds";

/** Loads the game again from the welcome screen, as on its first run. */
function restartGame(): void {
  history.replaceState(null, "", location.pathname + location.search);
  location.reload();
}

/**
 * Settings → Data (round-3b 19): what this browser has cached for 9to5, with a reset per category
 * or for all of it. Files on disk are never touched.
 */
export function DataSection({ services }: { readonly services: AppServices }): JSX.Element {
  const [entries, setEntries] = useState<readonly DataEntry[]>([]);
  const [version, setVersion] = useState(0);
  const folder = userFolderState.value;
  const changed =
    JSON.stringify(services.settings.settings.value) !== JSON.stringify(defaultSettings());
  const folderName = folder.kind === "browser" ? undefined : folder.name;
  useEffect(() => {
    let live = true;
    void describeData(services.storage, { settingsChanged: changed, folderName }).then((e) => {
      if (live) setEntries(e);
    });
    return () => {
      live = false;
    };
  }, [version, changed, folderName]);
  const reset = async (cats: readonly DataCategory[]): Promise<void> => {
    try {
      await resetData(services.storage, cats, {
        resetSettings: () => services.settings.save(defaultSettings()),
        forgetFolder: disconnectUserFolder,
      });
      services.status.notify("success", "Data reset.");
    } catch (e) {
      services.status.notify("error", `Data was not reset: ${String(e)}`);
    }
    setVersion((v) => v + 1);
  };
  const resetAll = async (): Promise<void> => {
    try {
      await resetEverything(services.storage, {
        forgetFolder: disconnectUserFolder,
        clearPage: clearPageData,
      });
      restartGame();
    } catch (e) {
      services.status.notify("error", `Data was not reset: ${String(e)}`);
      setVersion((v) => v + 1);
    }
  };
  return (
    <Section
      title="Data"
      description="What 9to5 keeps in this browser. Worlds saved to disk are not touched; the World Inspector manages those."
    >
      <DataTable entries={entries} onReset={(c) => void reset([c])} />
      <div class="button-row">
        <HoldButton class="ui-button ui-button--danger" onHold={() => void resetAll()}>
          Reset everything
        </HoldButton>
      </div>
    </Section>
  );
}

/** The categories of cached data with a Reset button each. */
function DataTable(props: {
  readonly entries: readonly DataEntry[];
  readonly onReset: (category: DataCategory) => void;
}): JSX.Element {
  const { entries } = props;
  return (
    <table class="data-table" aria-label="Cached data">
      <tbody>
        {entries.map((e) => (
          <tr key={e.id}>
            <th scope="row">
              {DATA_LABELS[e.id].label}
              <span class="muted"> {DATA_LABELS[e.id].what}</span>
            </th>
            <td>{e.summary}</td>
            <td>
              <HoldButton
                class="ui-button ui-button--secondary"
                why={e.count === 0 && "Nothing is stored."}
                onHold={() => {
                  props.onReset(e.id);
                }}
              >
                Reset
              </HoldButton>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
