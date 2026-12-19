import type { ScenarioFolder } from "./bundled";

/** A folder the player chose (not bundled): kept in memory for this page only. */
const chosen = new Map<string, ScenarioFolder>();

/** The id prefix of chosen folders in Play routes (`#/play/folder:<name>`). */
export const FOLDER_PREFIX = "folder:";

/**
 * Reads a chosen directory (an `<input webkitdirectory>` file list) into scenario folders: every
 * directory that holds JSON files is one scenario. Unreadable or non-JSON files are skipped.
 */
export async function readFolders(list: Iterable<File>): Promise<ScenarioFolder[]> {
  const docs = new Map<string, Map<string, unknown>>();
  const assets = new Map<string, Map<string, Uint8Array>>();
  for (const file of list) {
    const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    const parts = rel.split("/");
    const name = parts.pop() ?? file.name;
    const dir = parts.join("/");
    if (name.endsWith(".json")) {
      try {
        const map = docs.get(dir) ?? new Map<string, unknown>();
        map.set(name, JSON.parse(await file.text()));
        docs.set(dir, map);
      } catch {
        /* not valid JSON: the scenario will list the file as missing */
      }
    } else if (name.endsWith(".glb") && parts.at(-1) === "furnishing-assets") {
      const owner = parts.slice(0, -1).join("/");
      const map = assets.get(owner) ?? new Map<string, Uint8Array>();
      map.set(`furnishing-assets/${name}`, new Uint8Array(await file.arrayBuffer()));
      assets.set(owner, map);
    }
  }
  const out: ScenarioFolder[] = [];
  for (const [dir, files] of docs) {
    const id = `${FOLDER_PREFIX}${dir === "" ? "folder" : dir}`;
    const folder = { id, files, assets: assets.get(dir) ?? new Map<string, Uint8Array>() };
    chosen.set(id, folder);
    out.push(folder);
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

/** A previously chosen folder by id. */
export function chosenFolder(id: string): ScenarioFolder | undefined {
  return chosen.get(id);
}

/** Every folder chosen so far, in id order. */
export function chosenFolders(): ScenarioFolder[] {
  return [...chosen.values()].sort((a, b) => a.id.localeCompare(b.id));
}
