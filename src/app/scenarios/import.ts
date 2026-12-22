import type { StoragePort } from "../../core";
import { PACKAGE_EXT } from "../../workweek";
import { importScenario, scenarioInTree } from "./store";
import {
  folderPicker,
  readTree,
  refreshUserFolder,
  userRoot,
  type DirEntry,
  type FileEntry,
} from "./user-folder";
import { readZip } from "./zip";

/** How an import went: the scenario to open, or why nothing was imported. */
export interface ImportResult {
  readonly id?: string;
  readonly message: string;
}

type FilePicker = (options: {
  id?: string;
  multiple?: boolean;
  excludeAcceptAllOption?: boolean;
  types?: { description: string; accept: Record<string, string[]> }[];
}) => Promise<FileEntry[]>;

/** The browser's file picker, when it has one (Chrome and Edge). */
function filePicker(): FilePicker | undefined {
  const w = globalThis as unknown as { showOpenFilePicker?: FilePicker };
  return typeof w.showOpenFilePicker === "function"
    ? w.showOpenFilePicker.bind(globalThis)
    : undefined;
}

/** True when the browser can pick a `.scnr` file and then read the folder around it. */
export function canPickScnr(): boolean {
  return filePicker() !== undefined && folderPicker() !== undefined;
}

const isAbort = (e: unknown): boolean => e instanceof DOMException && e.name === "AbortError";

/**
 * Import with File System Access (SCR-050): the player picks a `.scnr` file. If it already sits in
 * the connected `content/user/` folder, that scenario is opened. Otherwise the browser asks for
 * the folder around it (the folder picker opens there), and the folder is copied into your
 * scenarios.
 */
export async function pickAndImport(storage: StoragePort): Promise<ImportResult> {
  const pickFile = filePicker();
  const pickFolder = folderPicker();
  if (!pickFile || !pickFolder) return { message: "This browser cannot pick a .scnr file." };
  let file: FileEntry | undefined;
  try {
    [file] = await pickFile({
      id: "9to5-import",
      multiple: false,
      excludeAcceptAllOption: true,
      types: [{ description: "9to5 scenario", accept: { "application/json": [PACKAGE_EXT] } }],
    });
  } catch (e) {
    return { message: isAbort(e) ? "" : "The file could not be opened." };
  }
  if (!file) return { message: "" };
  const root = userRoot();
  const inside = await root?.resolve?.(file).catch(() => null);
  if (root && inside?.length === 2) {
    await refreshUserFolder();
    return {
      id: `user/${inside[0] ?? ""}`,
      message: `${file.name} is already in content/user, so it was opened, not copied.`,
    };
  }
  let dir: DirEntry;
  try {
    dir = await pickFolder({ id: "9to5-import-folder", mode: "read", startIn: file });
  } catch (e) {
    return {
      message: isAbort(e)
        ? `Pick the folder that holds ${file.name} to import it.`
        : "The folder could not be opened.",
    };
  }
  const tree = await readTree(dir);
  const found = scenarioInTree(tree.texts, tree.binaries, file.name);
  if (!found) {
    return {
      message: `The folder "${dir.name}" does not hold ${file.name}, so nothing was imported.`,
    };
  }
  const id = await importScenario(storage, found);
  return { id, message: `Imported ${file.name} with ${String(found.texts.size)} files.` };
}

/**
 * Import from a file input (browsers without File System Access): a `.zip` of a scenario folder
 * is unpacked; a lone `.scnr` cannot be, because the page cannot read the files next to it.
 */
export async function importFromFile(storage: StoragePort, file: File): Promise<ImportResult> {
  if (file.name.toLowerCase().endsWith(PACKAGE_EXT)) {
    return {
      message:
        `This browser cannot read the files next to ${file.name}. Import the scenario as a .zip ` +
        "(Export zip makes one), or use Chrome or Edge.",
    };
  }
  let entries;
  try {
    entries = await readZip(new Uint8Array(await file.arrayBuffer()));
  } catch (e) {
    return { message: e instanceof Error ? e.message : "The zip file could not be read." };
  }
  const dec = new TextDecoder();
  const texts = new Map<string, string>();
  const assets = new Map<string, Uint8Array>();
  for (const e of entries) {
    if (/\.(json|scnr)$/i.test(e.path)) texts.set(e.path, dec.decode(e.data));
    else if (/\.(glb|svg|png|jpe?g|mp3|ogg|wav|m4a)$/i.test(e.path)) assets.set(e.path, e.data);
  }
  const found = scenarioInTree(texts, assets);
  if (!found) return { message: `${file.name} holds no .scnr file, so nothing was imported.` };
  const id = await importScenario(storage, found);
  return { id, message: `Imported ${found.name} from ${file.name}.` };
}
