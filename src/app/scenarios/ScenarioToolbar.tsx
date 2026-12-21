import type { ComponentChildren, JSX } from "preact";
import {
  connectUserFolder,
  folderPicker,
  reconnectUserFolder,
  refreshUserFolder,
  storageLabel,
  userFolderState,
} from "./user-folder";

/**
 * Refresh of the Play lobby and the Scenario Inspector list, with where scenarios are saved: the
 * connected `content/user/` folder or this browser (SCR-050). Refresh re-reads the folder.
 */
export function ScenarioToolbar(props: {
  readonly onNote: (text: string) => void;
  readonly onChanged: () => void;
  readonly children?: ComponentChildren;
}): JSX.Element {
  const state = userFolderState.value;
  const done = (message: string): void => {
    props.onNote(message);
    props.onChanged();
  };
  return (
    <>
      <p class="scn-actions">
        <button
          type="button"
          class="ui-button"
          onClick={() => {
            void refreshUserFolder().then((ok) => {
              done(
                ok
                  ? "Refreshed from content/user."
                  : state.kind === "reconnect"
                    ? "Reconnect the content/user folder to read it again."
                    : "Refreshed. Your scenarios are kept in this browser.",
              );
            });
          }}
        >
          Refresh
        </button>
        {props.children}
      </p>
      <p class="scn-storage muted" data-storage={state.kind} aria-live="polite">
        <span class={`scn-storage__dot scn-storage__dot--${state.kind}`} aria-hidden="true" />
        {storageLabel(state)}.{" "}
        {state.kind === "reconnect" ? (
          <button
            type="button"
            class="ui-button ui-button--small"
            onClick={() => {
              void reconnectUserFolder().then((ok) => {
                done(ok ? "Reconnected content/user." : "The browser did not allow the folder.");
              });
            }}
          >
            Reconnect
          </button>
        ) : null}
        {state.kind === "browser" && state.canConnect ? (
          <button
            type="button"
            class="ui-button ui-button--small"
            title="Pick the content/user folder of your 9to5 copy (or its content folder)"
            onClick={() => {
              void connectUserFolder().then((ok) => {
                if (ok)
                  done(
                    "Connected content/user. Save, Create, Import and Delete now change files there.",
                  );
              });
            }}
          >
            Connect content/user folder
          </button>
        ) : null}
        {state.kind !== "browser" ? <ChangeFolderButton done={done} /> : null}
        {state.kind === "browser" && !state.canConnect ? (
          <span>This browser cannot use a folder on disk; Export zip saves files.</span>
        ) : null}
      </p>
    </>
  );
}

/** Picks another `content/user/` folder when the remembered one is the wrong one. */
function ChangeFolderButton(props: {
  readonly done: (message: string) => void;
}): JSX.Element | null {
  if (folderPicker() === undefined) return null;
  return (
    <button
      type="button"
      class="ui-button ui-button--small"
      title="Pick another content/user folder if this is the wrong one"
      onClick={() => {
        void connectUserFolder().then((ok) => {
          if (ok) props.done("Now using the new content/user folder.");
        });
      }}
    >
      Change folder
    </button>
  );
}
