/**
 * The shipped worlds of the hosted version (SCR-2550). The page holds a catalog with what the
 * lists show; a world's files are downloaded when it is opened. Built by `tools/hosted-build.mjs`,
 * which puts this module in place of `shipped.ts`.
 */
import written from "virtual:shipped-worlds";
import { downloadBytes } from "../../platform";
import type { Shelf } from "./analyze";
import type { CatalogEntry } from "./catalog-entry";
import type { CatalogSound, WorldFolder } from "./folder";
import { parseJson } from "./summary";

/** What the build writes about one world. */
type CatalogWorld = Omit<CatalogEntry, "light" | "sounds"> & {
  /** The world's sounds, each with the address of its file. */
  readonly sounds: readonly CatalogSound[];
  readonly id: string;
  readonly shelf: Shelf;
  readonly bytes: number;
  /** The address of the file that lists the world's files. */
  readonly pack: string;
  /** The texts of the files the lists read, by path. */
  readonly light: Readonly<Record<string, string>>;
};

const catalog = written as readonly CatalogWorld[];

/** A world's downloaded file list: its texts, and where the other files are. */
interface Pack {
  readonly files: Readonly<Record<string, string>>;
  readonly assets: Readonly<Record<string, string>>;
  readonly songs: Readonly<Record<string, string>>;
}

const parsed = (files: Readonly<Record<string, string>>): Map<string, unknown> =>
  new Map(Object.entries(files).map(([name, text]) => [name, parseJson(text)]));

/** A world before it is downloaded: only the files the lists read. */
function stub(world: CatalogWorld): WorldFolder {
  return {
    id: world.id,
    shelf: world.shelf,
    files: parsed(world.light),
    assets: new Map(),
    bytes: world.bytes,
    catalog: { summary: world.summary, maxPp: world.maxPp, sounds: world.sounds },
  };
}

let folders: WorldFolder[] | undefined;
const loading = new Map<string, Promise<void>>();

/** The shipped world folders, by id; a downloaded one is whole. */
export function shippedFolders(): WorldFolder[] {
  folders ??= catalog.map(stub);
  return folders;
}

async function download(world: CatalogWorld): Promise<void> {
  const text = new TextDecoder().decode(await downloadBytes(world.pack));
  const pack = JSON.parse(text) as Pack;
  const assets = await Promise.all(
    Object.entries(pack.assets).map(
      async ([path, url]) => [path, await downloadBytes(url)] as const,
    ),
  );
  const songs = Object.entries(pack.songs);
  const full: WorldFolder = {
    ...stub(world),
    files: parsed(pack.files),
    assets: new Map(assets),
    ...(songs.length > 0 ? { songs: new Map(songs) } : {}),
  };
  folders = shippedFolders().map((f) => (f.id === world.id ? full : f));
}

/** Downloads a shipped world, once; any other id needs nothing. A failure can be tried again. */
export function loadShipped(id: string): Promise<void> {
  const world = catalog.find((w) => w.id === id);
  if (!world) return Promise.resolve();
  let found = loading.get(id);
  if (!found) {
    found = download(world).catch((error: unknown) => {
      loading.delete(id);
      throw error;
    });
    loading.set(id, found);
  }
  return found;
}
