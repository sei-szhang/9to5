import { fetchSong } from "../../game";
import type { WorldSummary } from "./analyze";
import type { WorldFolder } from "./folder";
import { loadShipped, shippedFolders } from "./shipped";
import { summarize } from "./summary";

export type { WorldFolder } from "./folder";
export { parseJson, sourceOf } from "./summary";

/** The shipped world folders (`content/tutorial/`, `story/` and `challenge/`), by id. */
export function bundledFolders(): WorldFolder[] {
  return shippedFolders();
}

/**
 * Makes sure every file of a shipped world is here: the hosted version downloads it first
 * (SCR-2550). Call it before reading more of a folder than the lists show, and read the folder
 * again afterwards.
 */
export function loadFolder(id: string): Promise<void> {
  return loadShipped(id);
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

/** The built-in models a world's files name (`base-chair`), to download before it is drawn. */
export function modelKeysOf(folder: WorldFolder): ReadonlySet<string> {
  const text = JSON.stringify([...folder.files.values()]);
  return new Set([...text.matchAll(/"((?:base|game)-[a-z0-9-]+)"/g)].map((m) => m[1] ?? ""));
}

/** One bundled world folder by id, or undefined. */
export function bundledFolder(id: string): WorldFolder | undefined {
  return bundledFolders().find((f) => f.id === id);
}

/** A folder's files never change (a save makes a new folder object), so its row is read once. */
const summaries = new WeakMap<WorldFolder, WorldSummary>();

/** Summary row of a folder. */
export function summarizeFolder(folder: WorldFolder): WorldSummary {
  if (folder.catalog) return folder.catalog.summary;
  const known = summaries.get(folder);
  if (known) return known;
  const row = summarize(folder);
  summaries.set(folder, row);
  return row;
}

/** All bundled rows (the presets). */
export function bundledSummaries(): WorldSummary[] {
  return bundledFolders().map(summarizeFolder);
}
