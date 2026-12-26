import { type WorldSummary } from "../analyze";
import { type WorldFolder } from "../bundled";
import { downloadBytes } from "../../download";
import { makeZip, type ZipEntry } from "../zip";
import { metaFileOf, newMeta } from "../meta";
import { type Texts } from "./types";

/** Downloads the world with its edits as a zip; returns the note to show. */
export function exportWorldZip(
  row: WorldSummary,
  texts: Texts,
  folder: WorldFolder | undefined,
): string {
  const root = zipRoot(row);
  downloadBytes(`${root}.zip`, makeZip(zipEntries(row, texts, folder)), "application/zip");
  return `Exported ${root}.zip. Unzip it into content/user/ to use it.`;
}

/** The folder name a world is saved under. */
function zipRoot(row: WorldSummary): string {
  return row.id.replace(/^[^/]+\//, "") || "world";
}

/** Every file of the world with its edits, plus a `.world` when it had none. */
function zipEntries(row: WorldSummary, texts: Texts, folder: WorldFolder | undefined): ZipEntry[] {
  const enc = new TextEncoder();
  const root = zipRoot(row);
  const today = new Date().toISOString().slice(0, 10);
  const names = new Set([...texts.keys(), metaFileOf(row.id)]);
  const entries: ZipEntry[] = [...names].map((name) => ({
    path: `${root}/${name}`,
    data: enc.encode(texts.get(name) ?? JSON.stringify(newMeta(row.name, today), null, 2)),
  }));
  for (const [path, data] of folder?.assets ?? []) entries.push({ path: `${root}/${path}`, data });
  return entries;
}
