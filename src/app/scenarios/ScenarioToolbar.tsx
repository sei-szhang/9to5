import { signal } from "@preact/signals";
import type { ComponentChildren, JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import type { StoragePort } from "../../core";
import type { ModalStore } from "../../ui";
import { browserScenarios, moveAllToFolder } from "./move";
import {
  connectUserFolder,
  folderPicker,
  reconnectUserFolder,
  refreshUserFolder,
  storageLabel,
  userFolderState,
} from "./user-folder";

/** What the storage status in the screen header last did, for the screen under it to show. */
const storageNews = signal<{ readonly text: string; readonly connected: boolean } | undefined>(
  undefined,
);

/**
 * Shows what {@link ScenarioStorage} did and re-reads the list, while this screen is open. When a
 * folder was just connected and scenarios are still kept in the browser, asks whether to move them.
 */
export function useStorageNews(
  onNote: (text: string) => void,
  onChanged: () => void,
  move: { readonly storage: StoragePort; readonly modals: ModalStore },
): void {
  const seen = useRef(storageNews.peek());
  const latest = useRef({ onNote, onChanged, move });
  latest.current = { onNote, onChanged, move };
  useEffect(
    () =>
      storageNews.subscribe((news) => {
        if (news === undefined || news === seen.current) return;
        seen.current = news;
        latest.current.onNote(news.text);
        latest.current.onChanged();
        if (news.connected) void offerMove(latest.current);
      }),
    [],
  );
}

/** The question asked after connecting a folder while scenarios are kept in the browser. */
async function offerMove(at: {
  readonly onNote: (text: string) => void;
  readonly onChanged: () => void;
  readonly move: { readonly storage: StoragePort; readonly modals: ModalStore };
}): Promise<void> {
  const { storage, modals } = at.move;
  const count = (await browserScenarios(storage)).length;
  if (count === 0) return;
  const yes = await modals.open<boolean>({
    title: "Move your scenarios to the folder?",
    dismissResult: false,
    render: (close) => (
      <div class="scn-leave">
        <p>
          {count === 1 ? "1 scenario is" : `${String(count)} scenarios are`} kept in this browser.
          Move {count === 1 ? "it" : "them"} into content/user, as files on your disk? A browser
          copy is removed only after its files are written and checked, and no existing folder is
          overwritten.
        </p>
        <span class="scn-actions">
          <button
            type="button"
            class="ui-button ui-button--primary"
            onClick={() => {
              close(true);
            }}
          >
            Move to the folder
          </button>
          <button
            type="button"
            class="ui-button"
            onClick={() => {
              close(false);
            }}
          >
            Keep in the browser
          </button>
        </span>
      </div>
    ),
  });
  if (!yes) return;
  at.onNote(await moveAllToFolder(storage));
  at.onChanged();
}

/**
 * Where scenarios are saved, at the top right of the Play lobby and the Scenario Inspector: the
 * connected `content/user/` folder or this browser, with the button that changes it (SCR-050).
 */
export function ScenarioStorage(): JSX.Element {
  const state = userFolderState.value;
  const done = (text: string, connected = false): void => {
    storageNews.value = { text, connected };
  };
  return (
    <p class="scn-storage muted" data-storage={state.kind} aria-live="polite">
      <span class={`scn-storage__dot scn-storage__dot--${state.kind}`} aria-hidden="true" />
      {storageLabel(state)}.{" "}
      {state.kind === "reconnect" ? (
        <button
          type="button"
          class="ui-button ui-button--small"
          onClick={() => {
            void reconnectUserFolder().then((ok) => {
              done(ok ? "Reconnected content/user." : "The browser did not allow the folder.", ok);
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
              if (ok) done("Connected content/user. New scenarios are saved as files there.", true);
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
  );
}

/** Refresh (re-reads the folder) and the other actions above the scenario list. */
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
  );
}

/** Picks another `content/user/` folder when the remembered one is the wrong one. */
function ChangeFolderButton(props: {
  readonly done: (message: string, connected: boolean) => void;
}): JSX.Element | null {
  if (folderPicker() === undefined) return null;
  return (
    <button
      type="button"
      class="ui-button ui-button--small"
      title="Pick another content/user folder if this is the wrong one"
      onClick={() => {
        void connectUserFolder().then((ok) => {
          if (ok) props.done("Now using the new content/user folder.", true);
        });
      }}
    >
      Change folder
    </button>
  );
}
