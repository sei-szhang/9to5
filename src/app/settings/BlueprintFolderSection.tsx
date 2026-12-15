import { useEffect, useState } from "preact/hooks";
import type { JSX } from "preact";
import type { BlueprintFolderInfo } from "../../core";
import { Button, Section, StatusPill } from "../../ui";
import type { AppServices } from "../composition-root";

/** Names listed after "Check folder"; the count covers the rest. */
const MAX_LISTED_FILES = 12;

/**
 * Settings → Files: the remembered folder of floor plan screenshots (SCR-013). Takes effect at
 * once; it is not part of the settings draft, because a folder handle is not a setting value.
 */
export function BlueprintFolderSection({
  services,
}: {
  readonly services: AppServices;
}): JSX.Element {
  const folders = services.blueprints;
  const [info, setInfo] = useState<BlueprintFolderInfo | undefined>();
  const [files, setFiles] = useState<readonly string[] | undefined>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void folders.current().then(setInfo);
  }, [folders]);

  const run = (action: () => Promise<void>): void => {
    setBusy(true);
    action()
      .catch((error: unknown) => {
        services.status.notify("error", `Blueprint folder: ${String(error)}`);
      })
      .finally(() => {
        setBusy(false);
      });
  };
  const actions: FolderActions = {
    choose: () => {
      run(async () => {
        const chosen = await folders.choose();
        if (!chosen) return;
        setInfo(chosen);
        setFiles(undefined);
      });
    },
    check: () => {
      run(async () => {
        const images = await folders.listImages();
        setFiles(images.map((f) => f.name));
        setInfo(await folders.current());
      });
    },
    forget: () => {
      run(async () => {
        await folders.forget();
        setInfo(undefined);
        setFiles(undefined);
      });
    },
  };

  return (
    <Section
      title="Blueprint folder"
      description="A folder on this computer that holds your floor plan screenshots. Choose it once; the Building Editor then lists screenshots from it, so you don't need to copy them next to 9to5. Nothing in the folder is uploaded or changed."
    >
      {folders.supported ? (
        <FolderControls info={info} files={files} busy={busy} actions={actions} />
      ) : (
        <p class="muted">
          This browser cannot remember folders. Use Chrome or Edge, or pick screenshots one at a
          time in the Building Editor.
        </p>
      )}
    </Section>
  );
}

/** Button handlers of {@link FolderControls}. */
interface FolderActions {
  readonly choose: () => void;
  readonly check: () => void;
  readonly forget: () => void;
}

/** Props for {@link FolderControls}. */
interface FolderControlsProps {
  readonly info: BlueprintFolderInfo | undefined;
  readonly files: readonly string[] | undefined;
  readonly busy: boolean;
  readonly actions: FolderActions;
}

function FolderControls({ info, files, busy, actions }: FolderControlsProps): JSX.Element {
  return (
    <>
      <p>
        {info ? (
          <>
            <strong>{info.name}</strong> <PermissionPill info={info} />
          </>
        ) : (
          <span class="muted">No folder chosen.</span>
        )}
      </p>
      <div class="button-row">
        <Button busy={busy} onClick={actions.choose}>
          {info ? "Choose another folder" : "Choose folder"}
        </Button>
        <Button disabled={!info || busy} onClick={actions.check}>
          Check folder
        </Button>
        <Button disabled={!info || busy} onClick={actions.forget}>
          Forget folder
        </Button>
      </div>
      {files ? <FileList names={files} /> : null}
      <p class="muted">
        Browsers show only the folder's name, never its full path. After Chrome restarts it may ask
        once more for permission to read the folder.
      </p>
    </>
  );
}

function PermissionPill({ info }: { readonly info: BlueprintFolderInfo }): JSX.Element {
  if (info.permission === "granted") return <StatusPill tone="ok">Readable</StatusPill>;
  if (info.permission === "denied") return <StatusPill tone="danger">Access refused</StatusPill>;
  return <StatusPill tone="warn">Asks for permission on next use</StatusPill>;
}

function FileList({ names }: { readonly names: readonly string[] }): JSX.Element {
  if (names.length === 0)
    return <p class="muted">No PNG, WebP or JPEG files found directly in this folder.</p>;
  const shown = names.slice(0, MAX_LISTED_FILES);
  const more = names.length - shown.length;
  return (
    <div role="status">
      <p>
        {names.length} screenshot{names.length === 1 ? "" : "s"} found:
      </p>
      <ul class="file-list">
        {shown.map((n) => (
          <li key={n}>{n}</li>
        ))}
        {more > 0 ? <li class="muted">and {more} more</li> : null}
      </ul>
    </div>
  );
}
