import type { ComponentChildren, JSX } from "preact";
import { openUserFolder, refreshLive, userFolderPath } from "./live";

/**
 * Refresh and "Open scenarios folder" of the Play lobby and the Scenario Editor. A web page cannot
 * open the file explorer, so the folder opens through the local server (`npm run serve`) and
 * otherwise its path is copied (SCR-042).
 */
export function ScenarioToolbar(props: {
  readonly onNote: (text: string) => void;
  readonly onChanged: () => void;
  readonly children?: ComponentChildren;
}): JSX.Element {
  return (
    <p class="scn-actions">
      <button
        type="button"
        class="ui-button"
        onClick={() => {
          void refreshLive().then((r) => {
            props.onNote(r.message);
            props.onChanged();
          });
        }}
      >
        Refresh
      </button>
      <button
        type="button"
        class="ui-button"
        title={userFolderPath()}
        onClick={() => {
          void openUserFolder().then(props.onNote);
        }}
      >
        Open scenarios folder
      </button>
      {props.children}
    </p>
  );
}
