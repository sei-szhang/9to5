import { dirOf } from "./package";
import type { ImageDef, ScenarioFiles, ScenarioProblem } from "./types";

/**
 * Pictures of the image bank (SCR-550). Scenario files can come from other people, so a picture is
 * only ever drawn as an image (`<img>` and canvas), where an SVG cannot run scripts or load
 * anything. {@link svgProblem} rejects such content as well, so an author is told.
 */
export const IMAGE_FILE = /\.(svg|png|jpe?g)$/i;

/** The largest picture file, in bytes. */
export const MAX_IMAGE_BYTES = 2_000_000;

const FORBIDDEN: readonly (readonly [RegExp, string])[] = [
  [/<!(DOCTYPE|ENTITY)/i, "a DOCTYPE or ENTITY declaration"],
  [/<(?:[\w-]+:)?(script|foreignObject|iframe|embed|object)\b/i, "a script or embedded page"],
  [/\son[a-z]+\s*=/i, "an event handler (on...=)"],
  [/javascript:/i, "a javascript: link"],
  [/(?:href|src)\s*=\s*(["'])(?!#|data:image\/(?:png|jpeg);)/i, "a link to something outside"],
  [/url\(\s*(["']?)(?!#)(?!\1\))/i, "a url() to something outside"],
  [/@import/i, "an @import"],
];

const ROOT_TAG = /<svg\b[^>]*>/i;

const attr = (tag: string, name: string): number | undefined => {
  const m = new RegExp(`\\s${name}\\s*=\\s*["']\\s*([0-9.]+)(px)?\\s*["']`, "i").exec(tag);
  return m?.[1] === undefined ? undefined : Number(m[1]);
};

/** Width and height of an SVG: its viewBox, else its width and height. */
function svgSize(tag: string): readonly [number, number] | undefined {
  const box = /\sviewBox\s*=\s*["']\s*([^"']+?)\s*["']/i.exec(tag)?.[1];
  const parts = box?.split(/[\s,]+/).map(Number);
  const w = parts?.[2] ?? attr(tag, "width");
  const h = parts?.[3] ?? attr(tag, "height");
  return w !== undefined && h !== undefined && w > 0 && h > 0 ? [w, h] : undefined;
}

/** Why the text is not an SVG that may be shown, or undefined when it is. */
export function svgProblem(text: string): string | undefined {
  const tag = ROOT_TAG.exec(text)?.[0];
  if (tag === undefined) return "It is not an SVG picture.";
  const bad = FORBIDDEN.find(([re]) => re.test(text));
  if (bad) return `The SVG holds ${bad[1]}, which is not allowed.`;
  if (!svgSize(tag)) return "The SVG needs a viewBox (or a width and a height).";
  return undefined;
}

/**
 * The SVG with a namespace and a pixel size from its viewBox (longest side 1024), so every browser
 * draws it onto a canvas at a known size.
 */
export function sizedSvg(text: string): string {
  return text.replace(ROOT_TAG, (tag) => {
    const [w, h] = svgSize(tag) ?? [1, 1];
    const k = 1024 / Math.max(w, h);
    let out = tag.replace(/\s(width|height)\s*=\s*(["'])[^"']*\2/gi, "");
    const extra = [
      / xmlns\s*=/.test(out) ? "" : ' xmlns="http://www.w3.org/2000/svg"',
      / viewBox\s*=/i.test(out) ? "" : ` viewBox="0 0 ${String(w)} ${String(h)}"`,
      ` width="${String(Math.round(w * k))}" height="${String(Math.round(h * k))}"`,
    ].join("");
    out = out.replace(/^<svg/i, `<svg${extra}`);
    return out;
  });
}

const PNG = [0x89, 0x50, 0x4e, 0x47];
const JPEG = [0xff, 0xd8, 0xff];
const startsWith = (bytes: Uint8Array, magic: readonly number[]): boolean =>
  magic.every((b, i) => bytes[i] === b);

/** The most pixels a side of a PNG or JPEG may have: a small file can unpack to a huge picture. */
export const MAX_IMAGE_SIDE = 4096;

/** Width and height a PNG's or JPEG's header gives; undefined when it gives none. */
function pixelSize(bytes: Uint8Array): readonly [number, number] | undefined {
  const at = (i: number): number => bytes[i] ?? 0;
  const two = (i: number): number => at(i) * 256 + at(i + 1);
  if (startsWith(bytes, PNG)) {
    if (bytes.length < 24) return undefined;
    return [two(16) * 65536 + two(18), two(20) * 65536 + two(22)];
  }
  // JPEG: walk the segments to the frame header (SOF0 to SOF15, without DHT, JPG and DAC).
  let i = 2;
  while (i + 8 < bytes.length && at(i) === 0xff) {
    const marker = at(i + 1);
    if (marker === 0xff) i += 1;
    else if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
      return [two(i + 7), two(i + 5)];
    else if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) i += 2;
    else i += 2 + two(i + 2);
  }
  return undefined;
}

/** Why the bytes of a picture file cannot be used, or undefined when they can. */
export function imageFileProblem(name: string, bytes: Uint8Array): string | undefined {
  if (bytes.byteLength > MAX_IMAGE_BYTES) return "The picture is larger than 2 MB.";
  if (/\.svg$/i.test(name)) return svgProblem(new TextDecoder().decode(bytes));
  const magic = /\.png$/i.test(name) ? PNG : JPEG;
  if (!startsWith(bytes, magic)) return "The file is not the kind of picture its name says.";
  return pixelSize(bytes)?.some((side) => side > MAX_IMAGE_SIDE)
    ? "The picture is wider or taller than 4096 pixels."
    : undefined;
}

function base64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

const svgUrl = (text: string): string =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sizedSvg(text))}`;

/** A data URL for one picture file, or undefined when it cannot be shown. */
export function fileImageUrl(name: string, bytes: Uint8Array): string | undefined {
  if (imageFileProblem(name, bytes) !== undefined) return undefined;
  if (/\.svg$/i.test(name)) return svgUrl(new TextDecoder().decode(bytes));
  return `data:image/${/\.png$/i.test(name) ? "png" : "jpeg"};base64,${base64(bytes)}`;
}

/** Reads a file by its path in the scenario folder. */
export type FolderAsset = (path: string) => Uint8Array | undefined;

/**
 * A data URL for a bank entry, from its `svg` text or its `file` (relative to `bankPath`);
 * undefined when it cannot be shown.
 */
export function imageUrl(def: ImageDef, bankPath: string, asset: FolderAsset): string | undefined {
  if (def.svg !== undefined) return svgProblem(def.svg) === undefined ? svgUrl(def.svg) : undefined;
  if (def.file === undefined) return undefined;
  const bytes = asset(dirOf(bankPath) + def.file);
  return bytes && fileImageUrl(def.file, bytes);
}

/** The checks of the image bank's pictures: exactly one source, present and safe. */
export function checkImages(f: ScenarioFiles, asset: FolderAsset): ScenarioProblem[] {
  const file = f.setup.files.imageBank;
  if (file === undefined) return [];
  const out: ScenarioProblem[] = [];
  for (const def of f.imageBank?.images ?? []) {
    let message: string | undefined;
    if ((def.svg === undefined) === (def.file === undefined))
      message = 'Give exactly one of "svg" and "file".';
    else if (def.svg !== undefined) message = svgProblem(def.svg);
    else if (def.file !== undefined) {
      const bytes = asset(dirOf(file) + def.file);
      message = bytes
        ? imageFileProblem(def.file, bytes)
        : `The picture file "${def.file}" is missing.`;
    }
    if (message !== undefined) out.push({ file, id: def.id, message });
  }
  return out;
}
