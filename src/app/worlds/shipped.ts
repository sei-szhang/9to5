/**
 * The shipped worlds as the single-file build holds them: every file is in the page. The hosted
 * build swaps this module for `shipped.web.ts`, which downloads them (SCR-2550).
 */
import { isSongUrl, songSize } from "../../game";
import { SHELVES, type Shelf } from "./analyze";
import type { WorldFolder } from "./folder";
import { parseJson } from "./summary";

/**
 * Every JSON and `.world` file of a shipped world folder, as text (`content/tutorial/<name>/**`,
 * `content/story/<name>/**` and `content/challenge/<name>/**`). Only these are built in: your own
 * worlds are read from `content/user/` through the folder you connect, or from this browser
 * (SCR-050).
 */
const TEXT_FILES = import.meta.glob<string>(
  "../../../content/{tutorial,story,challenge}/*/**/*.{json,world}",
  {
    eager: true,
    import: "default",
    query: "?raw",
  },
);

/** GLB, picture and sound files of every preset, as data URLs. */
const GLB_FILES = import.meta.glob<string>(
  "../../../content/{tutorial,story,challenge}/*/**/*.{glb,svg,png,jpg,jpeg,mp3,ogg,wav,m4a}",
  {
    eager: true,
    import: "default",
    query: "?inline",
  },
);

const MARKER = "/content/";

/** `preset/<name>`, the path inside that folder, and the class folder it is in. */
function split(path: string): { id: string; rel: string; shelf: Shelf } {
  const [list, name, ...rest] = path.slice(path.indexOf(MARKER) + MARKER.length).split("/");
  return {
    id: `preset/${name ?? ""}`,
    rel: rest.join("/"),
    shelf: SHELVES.find((s) => s === list) ?? "tutorial",
  };
}

function decodeDataUrl(url: string): Uint8Array {
  const comma = url.indexOf(",");
  // Vite inlines an SVG percent-encoded, everything else as base64.
  if (!url.slice(0, comma).endsWith(";base64"))
    return new TextEncoder().encode(decodeURIComponent(url.slice(comma + 1)));
  const bin = atob(url.slice(comma + 1));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

let cache: WorldFolder[] | undefined;

/** The shipped world folders, by id. */
export function shippedFolders(): WorldFolder[] {
  if (cache) return cache;
  const files = new Map<string, Map<string, unknown>>();
  const shelves = new Map<string, Shelf>();
  const bytes = new Map<string, number>();
  const count = (id: string, n: number): void => {
    bytes.set(id, (bytes.get(id) ?? 0) + n);
  };
  const enc = new TextEncoder();
  for (const [path, text] of Object.entries(TEXT_FILES)) {
    const { id, rel, shelf } = split(path);
    count(id, enc.encode(text).length);
    shelves.set(id, shelf);
    const doc = parseJson(text);
    if (doc === undefined) continue;
    const folder = files.get(id) ?? new Map<string, unknown>();
    folder.set(rel, doc);
    files.set(id, folder);
  }
  const assets = new Map<string, Map<string, Uint8Array>>();
  const songs = new Map<string, Map<string, string>>();
  for (const [path, url] of Object.entries(GLB_FILES)) {
    const { id, rel } = split(path);
    if (isSongUrl(url)) {
      songs.set(id, (songs.get(id) ?? new Map<string, string>()).set(rel, url));
      count(id, songSize(url));
      continue;
    }
    const folder = assets.get(id) ?? new Map<string, Uint8Array>();
    const data = decodeDataUrl(url);
    folder.set(rel, data);
    count(id, data.length);
    assets.set(id, folder);
  }
  cache = [...files]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, docs]) => {
      const beside = songs.get(id);
      return {
        id,
        shelf: shelves.get(id) ?? "tutorial",
        files: docs,
        assets: assets.get(id) ?? new Map(),
        ...(beside ? { songs: beside } : {}),
        bytes: bytes.get(id) ?? 0,
      };
    });
  return cache;
}

/** Nothing to wait for: every file is in the page. */
export function loadShipped(_id: string): Promise<void> {
  return Promise.resolve();
}
