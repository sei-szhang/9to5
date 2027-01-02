import type { JSX } from "preact";
import {
  dirOf,
  fileImageUrl,
  IMAGE_FILE,
  imageUrl,
  type ImageDef,
  type PictureEntry,
} from "../../workweek";
import { ZoomImage } from "../../ui";

const BANK_PATH = "lib/image-bank.json";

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

/**
 * Library → Images → Preview (SCR-550): every picture of the image bank, drawn, and the picture
 * files of the world.
 */
export function ImageBankPreview(props: {
  readonly bankPath: string;
  readonly text: string | undefined;
  readonly assets: ReadonlyMap<string, Uint8Array>;
}): JSX.Element {
  const images = listOf(props.text, "images");
  const named = new Set(images.map((i) => `${dirOf(props.bankPath)}${str(i.file)}`));
  const loose = [...props.assets.keys()].filter((p) => IMAGE_FILE.test(p) && !named.has(p)).sort();
  return (
    <div data-testid="image-bank-preview">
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
              <strong>{p}</strong>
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

/** One scenario's own part of the picture layout. */
interface OwnPictures {
  readonly pictures?: readonly Partial<PictureEntry>[];
  readonly remove?: readonly string[];
}

/** The scenarios' own parts of a layout that may be half-typed. */
function ownPictures(text: string | undefined): [string, OwnPictures][] {
  try {
    const doc = JSON.parse(text ?? "{}") as { scenarios?: Record<string, OwnPictures> };
    return Object.entries(doc.scenarios ?? {});
  } catch {
    return [];
  }
}

/** One placement with its picture and popup. */
function PictureRow(props: {
  readonly p: Partial<PictureEntry>;
  readonly def: Record<string, unknown> | undefined;
  readonly bankPath: string;
  readonly assets: ReadonlyMap<string, Uint8Array>;
}): JSX.Element {
  const { p } = props;
  return (
    <li>
      <Thumb def={props.def} bankPath={props.bankPath} assets={props.assets} />
      <strong>{str(p.id)}</strong>
      <span class="muted">{placeOf(p)}</span>
      {p.popup ? <span>Click to read: {str(p.popup.text)}</span> : null}
    </li>
  );
}

/**
 * Manifest → Pictures → Preview (SCR-550): every placement with its picture and popup, the shared
 * ones first and then each scenario's own (SCR-2650).
 */
export function PictureLayoutPreview(props: {
  readonly text: string | undefined;
  /** The image bank's text and path, edits included. */
  readonly bankText: string | undefined;
  readonly bankPath: string | undefined;
  readonly assets: ReadonlyMap<string, Uint8Array>;
}): JSX.Element {
  const images = new Map(listOf(props.bankText, "images").map((i) => [str(i.id), i]));
  const pictures = listOf(props.text, "pictures") as unknown as Partial<PictureEntry>[];
  const own = ownPictures(props.text);
  if (pictures.length === 0 && own.length === 0)
    return <p class="muted">No pictures placed yet.</p>;
  const list = (entries: readonly Partial<PictureEntry>[]): JSX.Element => (
    <ul class="scn-images">
      {entries.map((p) => (
        <PictureRow
          key={str(p.id)}
          p={p}
          def={images.get(str(p.imageId))}
          bankPath={props.bankPath ?? BANK_PATH}
          assets={props.assets}
        />
      ))}
    </ul>
  );
  return (
    <div data-testid="picture-layout-preview">
      {list(pictures)}
      {own.map(([id, part]) => (
        <section key={id} aria-label={id}>
          <h4>Only in {id}</h4>
          {part.remove?.length ? <p class="muted">Without: {part.remove.join(", ")}</p> : null}
          {list(part.pictures ?? [])}
        </section>
      ))}
    </div>
  );
}
