import { fetchSong, isSongUrl, songSize } from "../../game";
import {
  SHELVES,
  summarizeWorld,
  type Shelf,
  type WorldSource,
  type WorldSummary,
} from "./analyze";

/**
 * Every JSON and `.world` file of a shipped world folder, as text (`content/tutorial/<name>/**` and
 * `content/story/<name>/**`,
 * `content/challenge/<name>/**`). Only these are built in: your own worlds are read from `content/user/` through the folder
 * you connect, or from this browser (SCR-050).
 */
const TEXT_FILES = import.meta.glob<string>(
  "../../../content/{tutorial,story,challenge}/*/**/*.{json,world}",
  {
    eager: true,
    import: "default",
    query: "?raw",
  },
);

/** GLB and picture files of every preset, as data URLs. */
const GLB_FILES = import.meta.glob<string>(
  "../../../content/{tutorial,story,challenge}/*/**/*.{glb,svg,png,jpg,jpeg,mp3,ogg,wav,m4a}",
  {
    eager: true,
    import: "default",
    query: "?inline",
  },
);

const MARKER = "/content/";

/**
 * A world folder: its id (`preset/<name>` for a shipped one, or `user/<name>`) and its files by
 * path. The id does not say whether a shipped world is Test, Story or Challenge, so links and progress
 * stay the same when it moves between them (SCR-600).
 */
export interface WorldFolder {
  readonly id: string;
  /** The class of a shipped world; absent for your own. */
  readonly shelf?: Shelf;
  /** Parsed JSON files (and the `.world`) by path in the folder (`lib/people-bank.json`). */
  readonly files: ReadonlyMap<string, unknown>;
  /** GLBs by path in the folder (`lib/assets/chair.glb`). */
  readonly assets: ReadonlyMap<string, Uint8Array>;
  /**
   * Web build only (SCR-1280): sound files of a shipped world that are beside the page instead
   * of in `assets`, as URLs by path in the folder. {@link withSongs} downloads them.
   */
  readonly songs?: ReadonlyMap<string, string>;
  /**
   * Files that are not valid JSON, as their raw text (SCR-131): the editor loads them as text and
   * the problem list names them, so they can be fixed and saved there.
   */
  readonly raw?: ReadonlyMap<string, string>;
  /** Bytes of every file in the folder, of any kind, as stored. */
  readonly bytes?: number;
}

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

/** Parses JSON text; undefined when it is not valid JSON. */
export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

const songsOf = (songs: ReadonlyMap<string, string> | undefined) => (songs ? { songs } : {});

let cache: WorldFolder[] | undefined;

/** The shipped world folders (`content/tutorial/` and `content/story/`), by id. */
export function bundledFolders(): WorldFolder[] {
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
    .map(([id, docs]) => ({
      id,
      shelf: shelves.get(id) ?? "tutorial",
      files: docs,
      assets: assets.get(id) ?? new Map(),
      ...songsOf(songs.get(id)),
      bytes: bytes.get(id) ?? 0,
    }));
  return cache;
}

/**
 * The folder with every file in `assets`, for copying, exporting and the editor. Throws when a
 * song cannot be downloaded, so that no copy is made without its music.
 */
export async function withSongs(folder: WorldFolder): Promise<WorldFolder> {
  const { songs, ...rest } = folder;
  if (!songs) return folder;
  const assets = new Map(folder.assets);
  await Promise.all(
    [...songs].map(async ([path, url]) => {
      const bytes = await fetchSong(url);
      if (!bytes) throw new Error("Its music could not be downloaded. Check your connection.");
      assets.set(path, bytes);
    }),
  );
  return { ...rest, assets };
}

/** One bundled world folder by id, or undefined. */
export function bundledFolder(id: string): WorldFolder | undefined {
  return bundledFolders().find((f) => f.id === id);
}

/** Where a folder came from: `preset` ships with the game, `user` is yours. */
export function sourceOf(id: string): WorldSource | undefined {
  if (id.startsWith("preset/")) return "preset";
  if (id.startsWith("user/")) return "user";
  return undefined;
}

const linesOf = (text: string): number => text.trimEnd().split("\n").length;

/**
 * Lines of every JSON file as the editor shows it, so the same world counts the same wherever
 * it is kept.
 */
function jsonLines(folder: WorldFolder): number {
  let n = 0;
  for (const doc of folder.files.values()) n += linesOf(JSON.stringify(doc, null, 2));
  for (const text of folder.raw?.values() ?? []) n += linesOf(text);
  return n;
}

/** A folder's files never change (a save makes a new folder object), so its row is read once. */
const summaries = new WeakMap<WorldFolder, WorldSummary>();

/** Summary row of a folder. */
export function summarizeFolder(folder: WorldFolder): WorldSummary {
  const known = summaries.get(folder);
  if (known) return known;
  const summary = summarizeWorld({
    id: folder.id,
    source: sourceOf(folder.id) ?? "user",
    shelf: folder.shelf,
    files: folder.files,
    raw: folder.raw ?? new Map(),
  });
  const row = { ...summary, size: { lines: jsonLines(folder), bytes: folder.bytes ?? 0 } };
  summaries.set(folder, row);
  return row;
}

/** All bundled rows (the presets). */
export function bundledSummaries(): WorldSummary[] {
  return bundledFolders().map(summarizeFolder);
}
