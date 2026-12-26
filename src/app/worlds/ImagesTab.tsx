import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import {
  dirOf,
  fileImageUrl,
  IMAGE_FILE,
  imageFileProblem,
  imageUrl,
  type ImageDef,
  type PictureEntry,
} from "../../workweek";
import { ZoomImage, off } from "../../ui";
import { assetPathFor } from "./AssetsTab";

const BANK_PATH = "lib/image-bank.json";
const DIR = "images/";

/** The list named `key` of a JSON text; empty when the text does not parse or has none. */
function listOf(text: string | undefined, key: "images" | "pictures"): Record<string, unknown>[] {
  try {
    const list = (JSON.parse(text ?? "null") as Record<string, unknown> | null)?.[key];
    return Array.isArray(list)
      ? list.filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null)
      : [];
  } catch {
    return [];
  }
}

const str = (v: unknown): string => (typeof v === "string" || typeof v === "number" ? `${v}` : "");

/** The bank entry `def` as a picture, or nothing when it cannot be shown. */
function Thumb(props: {
  readonly def: Record<string, unknown> | undefined;
  readonly bankPath: string;
  readonly assets: ReadonlyMap<string, Uint8Array>;
}): JSX.Element {
  const def = props.def as ImageDef | undefined;
  const url = def && imageUrl(def, props.bankPath, (p) => props.assets.get(p));
  return url === undefined ? (
    <span class="scn-image scn-image--none">No preview</span>
  ) : (
    <ZoomImage imageClass="scn-image" src={url} alt={str(def?.label)} />
  );
}

/** Reads picked files; usable pictures go to `onAdd`. Returns the words about each file. */
async function addFiles(
  files: FileList,
  dir: string,
  onAdd: (path: string, bytes: Uint8Array) => void,
): Promise<string> {
  const notes: string[] = [];
  for (const file of [...files]) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const problem = IMAGE_FILE.test(file.name)
      ? imageFileProblem(file.name, bytes)
      : "Only .svg, .png and .jpg files can be added.";
    if (problem !== undefined) {
      notes.push(`${file.name} was not added. ${problem}`);
      continue;
    }
    const path = assetPathFor(dir, file.name);
    onAdd(path, bytes);
    notes.push(
      `Added ${path}. Name it in the image bank as "file": "${path.slice(dirOf(BANK_PATH).length)}", then save.`,
    );
  }
  return notes.join(" ");
}

/**
 * Library → Images → Preview (SCR-550): every picture of the image bank, drawn, and the picture
 * files of the world. **Add image** takes a safe SVG, a PNG or a JPEG.
 */
export function ImageBankPreview(props: {
  readonly bankPath: string;
  readonly text: string | undefined;
  readonly assets: ReadonlyMap<string, Uint8Array>;
  readonly unsaved: ReadonlySet<string>;
  readonly readOnly: boolean;
  readonly onAdd: (path: string, bytes: Uint8Array) => void;
}): JSX.Element {
  const input = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");
  const images = listOf(props.text, "images");
  const dir = `${dirOf(props.bankPath)}${DIR}`;
  const named = new Set(images.map((i) => `${dirOf(props.bankPath)}${str(i.file)}`));
  const loose = [...props.assets.keys()].filter((p) => IMAGE_FILE.test(p) && !named.has(p)).sort();
  return (
    <div data-testid="image-bank-preview">
      <p class="scn-actions">
        <button
          type="button"
          class="ui-button"
          {...off(props.readOnly && "This world cannot be changed. Copy it first.")}
          onClick={() => {
            input.current?.click();
          }}
        >
          Add image
        </button>
        <input
          ref={input}
          type="file"
          hidden
          multiple
          accept=".svg,.png,.jpg,.jpeg"
          data-testid="add-image"
          onChange={(e) => {
            const el = e.currentTarget;
            if (el.files) {
              void addFiles(el.files, dir, props.onAdd).then((words) => {
                setNote(words);
                el.value = "";
              });
            }
          }}
        />
        <span class="muted" aria-live="polite">
          {note}
        </span>
      </p>
      {images.length === 0 && loose.length === 0 ? <p class="muted">No pictures yet.</p> : null}
      <ul class="scn-images">
        {images.map((i) => (
          <li key={str(i.id)}>
            <Thumb def={i} bankPath={props.bankPath} assets={props.assets} />
            <strong>{str(i.label)}</strong>
            <span class="muted">
              {str(i.id)} · {str(i.file) || "SVG text"}
            </span>
          </li>
        ))}
        {loose.map((p) => {
          const bytes = props.assets.get(p);
          const url = bytes && fileImageUrl(p, bytes);
          return (
            <li key={p}>
              {url === undefined ? null : <ZoomImage imageClass="scn-image" src={url} alt={p} />}
              <strong>
                {p}
                {props.unsaved.has(p) ? " *" : ""}
              </strong>
              <span class="muted">Not named in the image bank</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Where a picture is, in words. */
function placeOf(p: Partial<PictureEntry>): string {
  const where = p.on === "floor" ? "floor" : `${str(p.side)} wall`;
  return `${str(p.floorId)} · ${str(p.spaceId)} · ${where}`;
}

/** Manifest → Pictures → Preview (SCR-550): every placement with its picture and popup. */
export function PictureLayoutPreview(props: {
  readonly text: string | undefined;
  /** The image bank's text and path, edits included. */
  readonly bankText: string | undefined;
  readonly bankPath: string | undefined;
  readonly assets: ReadonlyMap<string, Uint8Array>;
}): JSX.Element {
  const images = new Map(listOf(props.bankText, "images").map((i) => [str(i.id), i]));
  const pictures = listOf(props.text, "pictures") as unknown as Partial<PictureEntry>[];
  if (pictures.length === 0) return <p class="muted">No pictures placed yet.</p>;
  return (
    <ul class="scn-images" data-testid="picture-layout-preview">
      {pictures.map((p) => (
        <li key={str(p.id)}>
          <Thumb
            def={images.get(str(p.imageId))}
            bankPath={props.bankPath ?? BANK_PATH}
            assets={props.assets}
          />
          <strong>{str(p.id)}</strong>
          <span class="muted">{placeOf(p)}</span>
          {p.popup ? <span>Click to read: {str(p.popup.text)}</span> : null}
        </li>
      ))}
    </ul>
  );
}
