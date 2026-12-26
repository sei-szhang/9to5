import { signal } from "@preact/signals";
import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import type { StoragePort } from "../../core";
import type { ModalStore } from "../../ui";
import { browserWorlds, moveAllToFolder } from "./move";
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
 * Shows what {@link WorldStorage} did and re-reads the list, while this screen is open. When a
 * folder was just connected and worlds are still kept in the browser, asks whether to move them.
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

/** The question asked after connecting a folder while worlds are kept in the browser. */
async function offerMove(at: {
  readonly onNote: (text: string) => void;
  readonly onChanged: () => void;
  readonly move: { readonly storage: StoragePort; readonly modals: ModalStore };
}): Promise<void> {
  const { storage, modals } = at.move;
  const count = (await browserWorlds(storage)).length;
  if (count === 0) return;
  const yes = await modals.open<boolean>({
    title: "Move your worlds to the folder?",
    dismissResult: false,
    render: (close) => (
      <div class="scn-leave">
        <p>
          {count === 1 ? "1 world is" : `${String(count)} worlds are`} kept in this browser. Move{" "}
          {count === 1 ? "it" : "them"} into content/user, as files on your disk? A browser copy is
          removed only after its files are written and checked, and no existing folder is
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
 * Where worlds are saved, at the top right of the Play lobby and the World Inspector: the
 * connected `content/user/` folder or this browser, with the button that changes it (SCR-050).
 */
export function WorldStorage(): JSX.Element {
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
              if (ok) done("Connected content/user. New worlds are saved as files there.", true);
            });
          }}
        >
          Connect content/user folder
        </button>
      ) : null}
      {state.kind !== "browser" ? <ChangeFolderButton done={done} /> : null}
      {state.kind === "folder" ? (
        <RefreshButton
          onRefresh={() => {
            // No status text: the list simply reads the folder again (SCR-1790).
            void refreshUserFolder().then(() => {
              done("");
            });
          }}
        />
      ) : null}
      {state.kind === "browser" && !state.canConnect ? (
        <span>This browser cannot use a folder on disk; Export zip saves files.</span>
      ) : null}
    </p>
  );
}

/** What Refresh does while the World Editor shows a world kept on disk. */
export const editorRefresh = signal<(() => void) | undefined>(undefined);

function RefreshButton({ onRefresh }: { readonly onRefresh: () => void }): JSX.Element {
  return (
    <button
      type="button"
      class="ui-button ui-button--small"
      title="Read the saved files again, for changes made outside the game"
      onClick={onRefresh}
    >
      Refresh
    </button>
  );
}

/** The World Editor's Refresh, at the top right: nothing for a world not read from disk. */
export function EditorRefresh(): JSX.Element | null {
  const refresh = editorRefresh.value;
  return refresh === undefined ? null : (
    <p class="scn-storage muted">
      <RefreshButton onRefresh={refresh} />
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
