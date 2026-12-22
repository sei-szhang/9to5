import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import { dirOf, glbJson, glbVariants } from "../../workweek";
import { GlbPreview } from "./GlbPreview";

const DEFAULT_DIR = "lib/assets/";

/** The folder new GLBs go in: where the existing ones are, else `lib/assets/`. */
export function assetDirOf(paths: Iterable<string>): string {
  for (const p of paths) return dirOf(p) || DEFAULT_DIR;
  return DEFAULT_DIR;
}

/** A path for a picked file: its name in the asset folder, lower-case, no spaces. */
export function assetPathFor(dir: string, fileName: string): string {
  const base = fileName
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${dir}${base}`;
}

/** Why bytes are not a usable GLB, or undefined when they are. */
export function glbProblem(name: string, bytes: Uint8Array): string | undefined {
  return glbJson(bytes) === undefined
    ? `${name} is not a valid GLB file, so it was not added.`
    : undefined;
}

/** Reads picked files; valid GLBs go to `onAdd`. Returns the words about each file. */
async function addFiles(
  files: FileList,
  dir: string,
  onAdd: (path: string, bytes: Uint8Array) => void,
): Promise<{ readonly note: string; readonly last: string | undefined }> {
  const notes: string[] = [];
  let last: string | undefined;
  for (const file of [...files]) {
    const data = new Uint8Array(await file.arrayBuffer());
    const problem = glbProblem(file.name, data);
    if (problem) {
      notes.push(problem);
      continue;
    }
    last = assetPathFor(dir, file.name);
    onAdd(last, data);
    notes.push(`Added ${last}. Save the scenario to keep it.`);
  }
  return { note: notes.join(" "), last };
}

/** The Add GLB button with its hidden file dialog. */
function AddGlb(props: {
  readonly disabled: boolean;
  readonly onFiles: (files: FileList) => Promise<void>;
  readonly note: string;
}): JSX.Element {
  const input = useRef<HTMLInputElement>(null);
  return (
    <p class="scn-actions">
      <button
        type="button"
        class="ui-button"
        disabled={props.disabled}
        onClick={() => {
          input.current?.click();
        }}
      >
        Add GLB
      </button>
      <input
        ref={input}
        type="file"
        hidden
        multiple
        accept=".glb,model/gltf-binary"
        data-testid="add-glb"
        onChange={(e) => {
          const el = e.currentTarget;
          if (el.files) {
            void props.onFiles(el.files).then(() => {
              el.value = "";
            });
          }
        }}
      />
      <span class="muted" aria-live="polite">
        {props.note}
      </span>
    </p>
  );
}

/** What is known about the picked GLB, under its preview. */
function AssetInfo(props: { readonly path: string; readonly bytes: Uint8Array }): JSX.Element {
  const palettes = glbVariants(props.bytes);
  return (
    <p class="muted">
      {props.path} · {(props.bytes.byteLength / 1024).toFixed(0)} KB
      {palettes.length > 0 ? ` · palettes: ${palettes.join(", ")}` : ""}
    </p>
  );
}

/**
 * Library → Assets → GLB (SCR-102): every GLB of the scenario in a list; click one to see it turn on the
 * right. **Add GLB** opens a file dialog; a file is added only when it is a valid GLB, and is saved
 * with the scenario (listed with `*` until then).
 */
export function AssetsTab(props: {
  readonly assets: ReadonlyMap<string, Uint8Array>;
  /** Paths added in the editor and not saved yet. */
  readonly unsaved: ReadonlySet<string>;
  readonly readOnly: boolean;
  readonly onAdd: (path: string, bytes: Uint8Array) => void;
}): JSX.Element {
  // Picture files are shown by the Images element (SCR-550).
  const names = [...props.assets.keys()].filter((n) => /\.glb$/i.test(n)).sort();
  const [picked, setPicked] = useState<string | undefined>();
  const [note, setNote] = useState("");
  const current = picked !== undefined && props.assets.has(picked) ? picked : names[0];
  const bytes = current === undefined ? undefined : props.assets.get(current);
  const onFiles = async (files: FileList): Promise<void> => {
    const done = await addFiles(files, assetDirOf(names), props.onAdd);
    if (done.last !== undefined) setPicked(done.last);
    setNote(done.note);
  };
  return (
    <div class="scn-nested">
      <AddGlb disabled={props.readOnly} onFiles={onFiles} note={note} />
      {names.length === 0 ? (
        <p class="muted">This scenario has no GLB models yet.</p>
      ) : (
        <div class="scn-assets">
          <ul class="scn-assets__list" aria-label="GLB models">
            {names.map((n) => (
              <li key={n}>
                <button
                  type="button"
                  class={`scn-assets__item${n === current ? " scn-assets__item--active" : ""}`}
                  onClick={() => {
                    setPicked(n);
                  }}
                >
                  {n.slice(dirOf(n).length)}
                  {props.unsaved.has(n) ? " *" : ""}
                </button>
              </li>
            ))}
          </ul>
          {bytes && current !== undefined ? (
            <div>
              <GlbPreview bytes={bytes} label={current} />
              <AssetInfo path={current} bytes={bytes} />
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
